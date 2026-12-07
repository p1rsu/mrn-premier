import { createInquiryDelivery, InquiryError, validateInquiry } from './inquiries.mjs';

const maxBodyBytes = 32 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function respond(status, body, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function readJson(request) {
  if (Number(request.headers.get('content-length')) > maxBodyBytes) {
    throw new InquiryError(413, 'This inquiry is too long.');
  }
  if (!request.body) throw new InquiryError(400, 'The inquiry could not be read.');
  const chunks = [];
  let length = 0;
  const reader = request.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        throw new InquiryError(413, 'This inquiry is too long.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new InquiryError(400, 'The inquiry could not be read.');
  }
}

function isCrossSite(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

export function createInquiryHandler(options = {}) {
  const deliver = createInquiryDelivery(options);
  const attempts = new Map();
  const windowMs = 10 * 60 * 1000;
  let nextSweep = 0;

  function checkRate(address) {
    const now = Date.now();
    if (now >= nextSweep) {
      for (const [key, entry] of attempts) if (entry.expires <= now) attempts.delete(key);
      nextSweep = now + 60_000;
    }
    let entry = attempts.get(address);
    if (!entry || entry.expires <= now) {
      if (!entry && attempts.size >= 10_000) return 60;
      entry = { count: 0, expires: now + windowMs };
      attempts.set(address, entry);
    }
    if (entry.count >= 8) return Math.ceil((entry.expires - now) / 1000);
    entry.count += 1;
    return 0;
  }

  return async function handleInquiry(request, address) {
    if (request.method !== 'POST') return respond(405, { message: 'Use POST to submit an inquiry.' }, { Allow: 'POST' });
    if (isCrossSite(request)) return respond(403, { message: 'Submit inquiries from the website.' });
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return respond(415, { message: 'An inquiry must be sent as JSON.' });
    }
    const key = request.headers.get('idempotency-key');
    if (!uuid.test(key ?? '')) return respond(400, { message: 'The submission reference is missing or invalid.' });

    try {
      const { inquiry, errors } = validateInquiry(await readJson(request));
      if (!inquiry) return respond(422, { message: 'Please check your inquiry details.', errors });
      const retryAfter = checkRate(address);
      if (retryAfter) {
        return respond(429, { message: 'Too many inquiries. Please wait a few minutes and try again.' }, { 'Retry-After': retryAfter });
      }
      return respond(202, await deliver(inquiry, key));
    } catch (error) {
      if (error instanceof InquiryError) return respond(error.status, { message: error.message });
      return respond(502, { message: 'We couldn’t confirm receipt. Your details are still here so you can try again.' });
    }
  };
}

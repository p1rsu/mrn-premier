import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createInquiryDelivery, InquiryError, validateInquiry } from './lib/inquiries.mjs';

const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));
const maxBodyBytes = 32 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function respond(response, code, body, headers = {}) {
  response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  if (Number(request.headers['content-length']) > maxBodyBytes) {
    request.resume();
    throw new InquiryError(413, 'This inquiry is too long.');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBodyBytes) {
      request.resume();
      throw new InquiryError(413, 'This inquiry is too long.');
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new InquiryError(400, 'The inquiry could not be read.');
  }
}

function isCrossSite(request) {
  if (request.headers['sec-fetch-site'] === 'cross-site') return true;
  const { origin, host } = request.headers;
  if (!origin) return false;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export function createWebsiteServer(options = {}) {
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

  return createServer({ requestTimeout: 20_000 }, async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Content-Security-Policy', "default-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch {
      return respond(response, 400, { message: 'Invalid URL.' });
    }
    if (pathname === '/api/inquiries') {
      if (request.method !== 'POST') return respond(response, 405, { message: 'Use POST to submit an inquiry.' }, { Allow: 'POST' });
      if (isCrossSite(request)) return respond(response, 403, { message: 'Submit inquiries from the website.' });
      if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        return respond(response, 415, { message: 'An inquiry must be sent as JSON.' });
      }
      const key = request.headers['idempotency-key'];
      if (!uuid.test(key ?? '')) return respond(response, 400, { message: 'The submission reference is missing or invalid.' });
      try {
        const { inquiry, errors } = validateInquiry(await readJson(request));
        if (!inquiry) return respond(response, 422, { message: 'Please check your inquiry details.', errors });
        const retryAfter = checkRate(request.socket.remoteAddress);
        if (retryAfter) {
          return respond(response, 429, { message: 'Too many inquiries. Please wait a few minutes and try again.' }, { 'Retry-After': retryAfter });
        }
        return respond(response, 202, await deliver(inquiry, key));
      } catch (error) {
        if (error instanceof InquiryError) return respond(response, error.status, { message: error.message });
        return respond(response, 502, { message: 'We couldn’t confirm receipt. Your details are still here so you can try again.' });
      }
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return respond(response, 405, { message: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    }
    const file = resolve(publicDirectory, pathname === '/' ? 'index.html' : `.${pathname}`);
    const type = mimeTypes[extname(file).toLowerCase()];
    if (!type || !file.startsWith(resolve(publicDirectory) + sep)) return respond(response, 404, { message: 'Page unavailable.' });
    try {
      const content = await readFile(file);
      response.writeHead(200, { 'Content-Type': type, 'Content-Length': content.length });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch (error) {
      const missing = ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code);
      respond(response, missing ? 404 : 500, { message: 'Page unavailable.' });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  createWebsiteServer().listen(port, host, () => console.log(`MRN Premier running at http://${host}:${port}`));
}

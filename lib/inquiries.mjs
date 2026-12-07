import { randomUUID } from 'node:crypto';
import { link, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { properties, project, services } from '../public/catalog.mjs';

const defaultInbox = fileURLToPath(new URL('../.data/inquiries/', import.meta.url));
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
export const inquiryLimits = { name: 100, email: 254, phone: 40, message: 4000 };

function findTopic(kind, reference) {
  if (kind === 'general' && reference === '') return { title: 'General consultation' };
  if (kind === 'property') return properties.find(item => item.id === reference);
  if (kind === 'project' && project.id === reference) return project;
  if (kind === 'service') return services.find(item => item.id === reference);
}

export function validateInquiry(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  if (typeof body.website !== 'string' || body.website.trim()) return {};

  const fields = {};
  const errors = {};
  for (const [name, limit] of Object.entries(inquiryLimits)) {
    const value = typeof body[name] === 'string' ? body[name].trim() : '';
    if (value.length > limit) errors[name] = `Use ${limit} characters or fewer.`;
    if (!value && name !== 'phone') errors[name] = 'Complete this field.';
    fields[name] = value;
  }
  if (fields.email && !emailPattern.test(fields.email)) errors.email = 'Enter a valid email address.';
  if (/[\x00-\x1f\x7f]/u.test(fields.name)) errors.name = 'Enter your name on one line.';
  if (fields.phone && !/^[+\d ()xX.-]+$/u.test(fields.phone)) errors.phone = 'Enter a phone number or leave this field blank.';

  const { kind, reference } = body;
  const topic = findTopic(kind, reference);
  if (!topic) return {};
  if (Object.keys(errors).length) return { errors };
  return { inquiry: { ...fields, kind, reference, topic: topic.title } };
}

export class InquiryError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function saveLocal(inbox, inquiry, key) {
  const destination = join(inbox, `${key}.json`);
  const temporary = join(inbox, `.${randomUUID()}.tmp`);
  await mkdir(inbox, { recursive: true, mode: 0o700 });
  await writeFile(temporary, JSON.stringify({ receivedAt: new Date().toISOString(), inquiry }, null, 2), {
    flag: 'wx',
    mode: 0o600,
  });
  try {
    // Publish the complete file without overwriting a previous attempt.
    await link(temporary, destination);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const saved = JSON.parse(await readFile(destination, 'utf8'));
    if (JSON.stringify(saved.inquiry) !== JSON.stringify(inquiry)) {
      throw new InquiryError(409, 'This submission reference was already used. Reload the form and try again.');
    }
  } finally {
    await unlink(temporary);
  }
  return { reference: key, delivery: 'local' };
}

export function createInquiryDelivery({ env = process.env, fetchImpl = fetch, inbox = defaultInbox } = {}) {
  const mode = env.INQUIRY_MODE || (env.NODE_ENV === 'production' ? 'email' : 'local');
  const { INQUIRY_TO: recipient, INQUIRY_FROM: sender, RESEND_API_KEY: apiKey } = env;
  return async (inquiry, key) => {
    if (mode === 'local' && env.NODE_ENV !== 'production') return saveLocal(inbox, inquiry, key);
    if (mode !== 'email' || !emailPattern.test(recipient ?? '') || !sender || !apiKey) {
      throw new InquiryError(503, 'Email delivery is temporarily unavailable. Please try again later.');
    }
    const text = [
      `Topic: ${inquiry.topic}`,
      `Type: ${inquiry.kind}`,
      inquiry.reference && `Reference: ${inquiry.reference}`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      inquiry.phone && `Phone: ${inquiry.phone}`,
    ].filter(Boolean).join('\n') + `\n\nMessage\n${inquiry.message}`;
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `mrn-inquiry/${key}`,
      },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        reply_to: [inquiry.email],
        subject: `MRN Premier website inquiry: ${inquiry.topic}`,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || typeof result?.id !== 'string' || !result.id) {
      if (response.status === 409 && result?.name === 'invalid_idempotent_request') {
        throw new InquiryError(409, 'This submission reference was already used. Reload the form and try again.');
      }
      throw new InquiryError(502, 'We couldn’t confirm receipt. Your details are still here so you can try again.');
    }
    return { reference: key, delivery: 'email' };
  };
}

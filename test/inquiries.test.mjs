import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createWebsiteServer } from '../scripts/local-server.mjs';
import vercelInquiries from '../api/inquiries.mjs';

const example = {
  name: 'Sample Visitor', email: 'visitor@example.com', phone: '+63 912 345 6789',
  message: 'I would like to schedule a viewing.', website: '',
  kind: 'property', reference: 'detached-family-home',
};

async function startServer(t, options) {
  const server = createWebsiteServer(options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}`;
  return {
    url,
    submit: (body, key = randomUUID(), headers = {}) => fetch(`${url}/api/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, ...headers },
      body: JSON.stringify(body),
    }),
  };
}

test('local inquiries retain the verified topic and retry without creating duplicates', async t => {
  const inbox = await mkdtemp(join(tmpdir(), 'mrn-inquiries-'));
  t.after(() => rm(inbox, { recursive: true, force: true }));
  const { url, submit } = await startServer(t, { env: { INQUIRY_MODE: 'local' }, inbox });
  const key = randomUUID();
  const responses = await Promise.all([submit(example, key), submit(example, key)]);
  for (const response of responses) {
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { reference: key, delivery: 'local' });
  }
  assert.deepEqual(await readdir(inbox), [`${key}.json`]);
  const saved = JSON.parse(await readFile(join(inbox, `${key}.json`), 'utf8'));
  assert.equal(saved.inquiry.topic, 'Detached family home');
  assert.equal(saved.inquiry.message, example.message);
  assert.equal((await submit({ ...example, message: 'A different request' }, key)).status, 409);
  assert.equal((await fetch(`${url}/.data/inquiries/${key}.json`)).status, 404);
});

test('the server rejects invalid form values, unknown references, and cross-site requests', async t => {
  const { submit } = await startServer(t, { env: { INQUIRY_MODE: 'local' } });
  const badEmail = await submit({ ...example, email: 'invalid' });
  assert.equal(badEmail.status, 422);
  assert.equal((await badEmail.json()).errors.email, 'Enter a valid email address.');
  assert.equal((await submit({ ...example, reference: 'unknown-listing' })).status, 422);
  assert.equal((await submit({ ...example, website: 'spam.example.com' })).status, 422);
  assert.equal((await submit(example, randomUUID(), { Origin: 'https://different.example.com' })).status, 403);
  assert.equal((await submit({ ...example, message: 'x'.repeat(40_000) })).status, 413);
});

test('email mode forwards the verified topic and reply address and requires an acceptance ID', async t => {
  let succeed = true;
  let request;
  const { submit } = await startServer(t, {
    env: {
      NODE_ENV: 'production', INQUIRY_TO: 'team@example.com',
      INQUIRY_FROM: 'Website <inquiries@example.com>', RESEND_API_KEY: 'test-key',
    },
    fetchImpl: async (url, options) => {
      request = { url, ...options };
      return succeed ? Response.json({ id: 'accepted-email-id' }) : Response.json({ name: 'validation_error' }, { status: 422 });
    },
  });
  const key = randomUUID();
  const response = await submit({ ...example, kind: 'service', reference: 'renovation' }, key);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { reference: key, delivery: 'email' });
  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.headers['Idempotency-Key'], `mrn-inquiry/${key}`);
  const email = JSON.parse(request.body);
  assert.deepEqual(email.to, ['team@example.com']);
  assert.deepEqual(email.reply_to, [example.email]);
  assert.match(email.subject, /Renovation/);
  assert.match(email.text, /Reference: renovation/);
  succeed = false;
  assert.equal((await submit(example)).status, 502);
});

test('production without email configuration cannot save or confirm a test submission', async t => {
  const { submit } = await startServer(t, { env: { NODE_ENV: 'production', INQUIRY_MODE: 'local' } });
  assert.equal((await submit(example)).status, 503);
});

test('the deployed inquiry entry point handles requests as a standalone function', async () => {
  const url = 'https://mrn-premier.vercel.app/api/inquiries';
  const read = await vercelInquiries.fetch(new Request(url));
  assert.equal(read.status, 405);
  assert.equal(read.headers.get('allow'), 'POST');

  const invalid = await vercelInquiries.fetch(new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: JSON.stringify({ ...example, reference: 'unknown-listing' }),
  }));
  assert.equal(invalid.status, 422);
  assert.equal(invalid.headers.get('cache-control'), 'no-store');
});

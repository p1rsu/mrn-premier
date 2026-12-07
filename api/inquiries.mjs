import { ipAddress, metric } from '@vercel/functions';
import { createInquiryHandler } from '../lib/http-inquiries.mjs';

const handleInquiry = createInquiryHandler({ env: { ...process.env, NODE_ENV: 'production' } });

export default {
  async fetch(request) {
    const started = performance.now();
    const response = await handleInquiry(request, ipAddress(request));
    if (request.method === 'POST') {
      const attributes = { status: String(response.status) };
      metric('inquiry.requests', 1, attributes);
      metric('inquiry.duration_ms', performance.now() - started, attributes);
    }
    return response;
  },
};

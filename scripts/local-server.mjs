import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createInquiryHandler } from '../lib/http-inquiries.mjs';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));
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

export function createWebsiteServer(options = {}) {
  const handleInquiry = createInquiryHandler(options);
  return createServer({ requestTimeout: 20_000 }, async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Content-Security-Policy', "default-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    let url;
    let pathname;
    try {
      url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return respond(response, 400, { message: 'Invalid URL.' });
    }
    if (pathname === '/api/inquiries') {
      try {
        const body = request.method === 'POST' ? Readable.toWeb(request) : undefined;
        const incoming = new Request(url, {
          method: request.method, headers: request.headers, body, duplex: 'half',
        });
        const result = await handleInquiry(incoming, request.socket.remoteAddress);
        const content = request.method === 'HEAD' ? undefined : await result.text();
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(content);
      } catch {
        respond(response, 400, { message: 'The inquiry could not be read.' });
      } finally {
        request.resume();
      }
      return;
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

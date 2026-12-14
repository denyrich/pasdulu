'use strict';
/** PasDulu server — zero dependencies, Node >=18. Run: npm start (PORT env). */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { CATALOG } = require('./lib/catalog');
const { fitCheck } = require('./lib/fit');
const clothsy = require('./lib/clothsy');

const PORT = process.env.PORT || 3000;
const MAX_BODY = 9 * 1024 * 1024; // two <=4MB images as base64 + overhead

function send(res, status, body, type = 'application/json') {
  const data = type === 'application/json' ? JSON.stringify(body) : body;
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(data);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('Body too large'), { status: 413 })); req.destroy(); } chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}
function dataUrlToBuffer(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(dataUrl || '');
  if (!m) return null;
  const buffer = Buffer.from(m[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) return null;
  return { buffer, contentType: m[1] };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', 'index.html')), 'text/html; charset=utf-8');
    }
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, clothsyMode: clothsy.mode(), mock: clothsy.mode() === 'mock' });
    if (url.pathname === '/api/catalog') return send(res, 200, { items: CATALOG });
    if (url.pathname === '/api/fit' && req.method === 'POST') {
      const { itemId, body } = await readJson(req);
      const item = CATALOG.find((i) => i.id === itemId);
      if (!item) return send(res, 404, { error: 'Item not found' });
      return send(res, 200, { item: item.title, fit: fitCheck(item, body || {}) });
    }
    if (url.pathname === '/api/tryon' && req.method === 'POST') {
      const { itemId, consent, adult, personDataUrl, garmentDataUrl, garmentUrl, body } = await readJson(req);
      if (consent !== true) return send(res, 403, { error: 'Photo-owner consent is required.', code: 'CONSENT_REQUIRED' });
      if (adult !== true) return send(res, 403, { error: 'Only adults (18+) may use try-on.', code: 'MINORS_PROHIBITED' });
      const item = CATALOG.find((i) => i.id === itemId);
      const title = item ? item.title : 'Preloved garment';
      const person = dataUrlToBuffer(personDataUrl);
      if (!person) return send(res, 400, { error: 'Person photo must be JPEG/PNG data URL, <=4 MB.', code: 'UNSUPPORTED_IMAGE' });
      let garment = dataUrlToBuffer(garmentDataUrl);
      if (!garment && garmentUrl && /^https:\/\//.test(garmentUrl)) garment = { url: garmentUrl };
      if (!garment) return send(res, 400, { error: 'Provide a garment photo upload or a public HTTPS garment URL.', code: 'GARMENT_REQUIRED' });
      const [result, fit] = await Promise.all([
        clothsy.tryOn({ person, garment, title, consent: true }),
        Promise.resolve(item && body ? fitCheck(item, body) : null),
      ]);
      return send(res, 200, { ...result, title, fit, aiLabel: result.mode === 'live' ? 'AI-generated image (Clothsy AI)' : 'MOCK placeholder — not AI-generated' });
    }
    return send(res, 404, { error: 'Not found' });
  } catch (e) {
    return send(res, e.status || 500, { error: e.message, code: e.code || 'INTERNAL' });
  }
});
if (require.main === module) server.listen(PORT, () => console.log(`PasDulu on http://localhost:${PORT} (Clothsy mode: ${clothsy.mode()})`));
module.exports = server;

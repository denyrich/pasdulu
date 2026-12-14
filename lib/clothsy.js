'use strict';
/**
 * Clothsy AI try-on client (server-side only — key never reaches browser).
 * Docs: https://clothsyai.fabricvton.com/docs/api/
 *   Base: https://api.clothsyai.fabricvton.com/api/v1
 *   POST /images            upload JPEG/PNG <=4MB -> { id, expiresAt } (24h)
 *   POST /tryons            { person:{imageId|url}, garment:{imageId|url}, title, consent:true }
 *                           header Idempotency-Key required (8-128 chars)
 *   GET  /tryons/{id}       poll 2-3s until status success|failed, resultUrl 24h
 * Without CLOTHSY_API_KEY this module runs in MOCK mode and says so in every
 * response — it never fabricates a try-on render.
 */
const BASE = process.env.CLOTHSY_BASE_URL || 'https://api.clothsyai.fabricvton.com/api/v1';
const KEY = process.env.CLOTHSY_API_KEY || '';
const mode = () => (KEY ? 'live' : 'mock');

function mockResult(title) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800">
<rect width="640" height="800" fill="#f1f3f5"/>
<rect x="40" y="40" width="560" height="720" rx="24" fill="#fff" stroke="#adb5bd" stroke-dasharray="10 8"/>
<text x="320" y="360" font-family="sans-serif" font-size="44" font-weight="bold" fill="#e03131" text-anchor="middle">MOCK RESULT</text>
<text x="320" y="410" font-family="sans-serif" font-size="22" fill="#495057" text-anchor="middle">No Clothsy API key configured yet.</text>
<text x="320" y="445" font-family="sans-serif" font-size="22" fill="#495057" text-anchor="middle">This is NOT an AI try-on render.</text>
<text x="320" y="500" font-family="sans-serif" font-size="20" fill="#868e96" text-anchor="middle">${String(title).replace(/[<>&]/g, '')}</text></svg>`;
  return {
    mode: 'mock',
    label: 'MOCK — Clothsy API key not configured; no AI render was produced.',
    status: 'success',
    resultUrl: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
  };
}

async function api(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { Authorization: `Bearer ${KEY}`, ...(opts.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || `Clothsy HTTP ${res.status}`);
    err.code = body.code || 'HTTP_' + res.status; err.status = res.status;
    throw err;
  }
  return body;
}

async function uploadImage(buffer, contentType) {
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: contentType }), 'photo.jpg');
  return api('/images', { method: 'POST', body: form });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** person/garment: {buffer, contentType} or {url} */
async function tryOn({ person, garment, title, consent }) {
  if (consent !== true) { const e = new Error('Consent required'); e.code = 'CONSENT_REQUIRED'; throw e; }
  if (!KEY) { await sleep(600); return mockResult(title); }
  const personRef = person.url ? { url: person.url } : { imageId: (await uploadImage(person.buffer, person.contentType)).id };
  const garmentRef = garment.url ? { url: garment.url } : { imageId: (await uploadImage(garment.buffer, garment.contentType)).id };
  const idem = 'pasdulu-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  const created = await api('/tryons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idem },
    body: JSON.stringify({ person: personRef, garment: garmentRef, title, consent: true }),
  });
  for (let i = 0; i < 30; i++) {
    const t = await api(`/tryons/${created.id}`);
    if (t.status === 'success') return { mode: 'live', label: 'AI-generated try-on by Clothsy AI', status: 'success', resultUrl: t.resultUrl };
    if (t.status === 'failed') { const e = new Error(t.message || 'Try-on failed (credit refunded)'); e.code = 'TRYON_FAILED'; throw e; }
    await sleep(2500);
  }
  const e = new Error('Try-on timed out while polling'); e.code = 'TIMEOUT'; throw e;
}

module.exports = { tryOn, mode, mockResult };

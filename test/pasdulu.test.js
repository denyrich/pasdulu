'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { fitCheck } = require('../lib/fit');
const clothsy = require('../lib/clothsy');
const server = require('../server');

const jacket = { category: 'outer', measurements: { chest: 108, length: 64 } };

test('fit: ideal ease scores 100', () => {
  const f = fitCheck(jacket, { chest: 94, height: 170 });
  assert.equal(f.score, 100); assert.equal(f.verdict, 'Great fit'); assert.equal(f.easeCm, 14);
});
test('fit: too tight flagged', () => {
  const f = fitCheck(jacket, { chest: 115 });
  assert.equal(f.verdict, 'Too tight'); assert.ok(f.score < 50);
});
test('fit: bottoms use waist', () => {
  const f = fitCheck({ category: 'bottom', measurements: { waist: 74, length: 98 } }, { waist: 72, height: 165 });
  assert.equal(f.measuredOn, 'waist'); assert.equal(f.score, 100);
});
test('mock mode is clearly labelled, never a fake render', async () => {
  assert.equal(clothsy.mode(), 'mock'); // no key in test env
  const r = await clothsy.tryOn({ person: {}, garment: {}, title: 'Denim Jacket', consent: true });
  assert.equal(r.mode, 'mock'); assert.match(r.label, /MOCK/);
  const svg = Buffer.from(r.resultUrl.split(',')[1], 'base64').toString();
  assert.match(svg, /MOCK RESULT/); assert.match(svg, /NOT an AI try-on render/);
});
test('consent gate enforced in client', async () => {
  await assert.rejects(() => clothsy.tryOn({ person: {}, garment: {}, title: 'x', consent: false }), /Consent/);
});
test('server: health reports mock, tryon requires consent+adult', async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const h = await (await fetch(base + '/api/health')).json();
    assert.equal(h.mock, true);
    const bad = await fetch(base + '/api/tryon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itemId: 'pd-001' }) });
    assert.equal(bad.status, 403);
    const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
    const ok = await (await fetch(base + '/api/tryon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itemId: 'pd-001', consent: true, adult: true, personDataUrl: px, garmentDataUrl: px, body: { chest: 94, height: 170 } }) })).json();
    assert.equal(ok.mode, 'mock'); assert.equal(ok.fit.score, 100);
  } finally { server.close(); }
});

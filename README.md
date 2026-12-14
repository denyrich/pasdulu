# PasDulu — Preloved Try-On & Fit Check

**Track: Fashion for Everyone** (resale) · HackTheFashion Global'26

Preloved/thrift garments exist in exactly one size. There's no "try the M instead" —
if it doesn't fit, the sale dies or the item comes back. PasDulu pairs the
**Clothsy AI virtual try-on API** with a **measurement-based fit check** so shoppers
can see a one-off piece on themselves *and* know whether its real chest/waist/length
measurements will actually fit their body before buying.

## What it does
1. Browse a preloved catalog — every item shows condition, seller, price (IDR) and
   real garment measurements in cm.
2. Upload your photo (re-encoded to JPEG in-browser: strips EXIF/GPS, capped at 1600px
   for the API's 4 MB limit) + garment photo or public HTTPS garment URL.
3. Consent + 18+ gates are enforced in UI **and** server (403 `CONSENT_REQUIRED` /
   `MINORS_PROHIBITED`).
4. Server-side Clothsy integration: `POST /images` → `POST /tryons`
   (garment title + `consent:true` + `Idempotency-Key`) → poll `GET /tryons/{id}`.
   The API key lives only in the server environment (`CLOTHSY_API_KEY`) — never in
   browser code or this repo.
5. Fit score (0–100) from wearing ease: garment circumference vs body circumference,
   with category-specific ideal ease (tops/dresses +6–14 cm, outerwear +10–20 cm,
   bottoms waist +1–5 cm), verdict + plain-language advice + length note.
6. Save looks to a local lookbook. Live results are labelled AI-generated.

## Mock mode (honest by design)
Without `CLOTHSY_API_KEY` the app runs in **MOCK mode**: a banner says so, every
result carries a red MOCK badge, and the placeholder image itself says
"MOCK RESULT — NOT an AI try-on render." It never fabricates a render.
Set the key and the same flow produces real Clothsy try-ons.

## Run
```bash
npm start            # http://localhost:3000  (mock mode)
CLOTHSY_API_KEY=... npm start   # live mode
npm test             # node:test — fit logic, mock labelling, consent gates, API
```
Zero dependencies. Node ≥ 18.

## API
- `GET /api/health` → `{ ok, clothsyMode: "mock"|"live" }`
- `GET /api/catalog`
- `POST /api/fit` `{ itemId, body:{chest,waist,height} }`
- `POST /api/tryon` `{ itemId, consent, adult, personDataUrl, garmentDataUrl|garmentUrl, body }`

Clothsy docs: https://clothsyai.fabricvton.com/docs/api/

## Privacy
Photos are processed only with explicit consent, adults only. Uploaded images at
Clothsy expire after 24 h (deleted ≤35 days per their docs). No photo is stored by
this server. Lookbook is browser-local only.

## License
MIT

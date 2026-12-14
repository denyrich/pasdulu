'use strict';
/**
 * Fit check for one-off preloved garments.
 * Preloved items exist in exactly one size, so instead of "pick M/L" we compare
 * the garment's real measured circumference (cm) against the shopper's body
 * circumference and score the wearing ease.
 * Ideal ease for tops/dresses: +6..+14 cm. Bottoms (waist): +1..+5 cm.
 */
const IDEAL = {
  top: { min: 6, max: 14, key: 'chest' },
  dress: { min: 6, max: 14, key: 'chest' },
  outer: { min: 10, max: 20, key: 'chest' },
  bottom: { min: 1, max: 5, key: 'waist' },
};

function scoreEase(ease, ideal) {
  if (ease < 0) return Math.max(0, 40 + ease * 8); // can't close / too tight
  if (ease < ideal.min) return 60 + (ease / ideal.min) * 30;
  if (ease <= ideal.max) return 100;
  const over = ease - ideal.max;
  return Math.max(35, 100 - over * 4); // oversized but wearable
}

function fitCheck(item, body) {
  const spec = IDEAL[item.category] || IDEAL.top;
  const garmentCm = item.measurements[spec.key];
  const bodyCm = body[spec.key];
  if (!garmentCm || !bodyCm) throw new Error(`missing ${spec.key} measurement`);
  const ease = +(garmentCm - bodyCm).toFixed(1);
  const score = Math.round(scoreEase(ease, spec));
  let verdict, advice;
  if (ease < 0) { verdict = 'Too tight'; advice = `Garment is ${Math.abs(ease)} cm smaller than your ${spec.key} — likely won't close comfortably.`; }
  else if (ease < spec.min) { verdict = 'Snug fit'; advice = 'Close to the body. Fine if you like a fitted look; risky over layers.'; }
  else if (ease <= spec.max) { verdict = 'Great fit'; advice = 'Ease is in the comfortable range for this category.'; }
  else { verdict = 'Oversized'; advice = 'Roomy/oversized look. Works styled loose; expect extra drape.'; }
  // Length sanity (optional)
  let lengthNote = null;
  if (item.measurements.length && body.height) {
    const ratio = item.measurements.length / body.height;
    lengthNote = ratio < 0.35 ? 'Cropped/short on your height.' : ratio > 0.62 ? 'Longline on your height.' : 'Regular length on your height.';
  }
  return { score, easeCm: ease, measuredOn: spec.key, garmentCm, bodyCm, verdict, advice, lengthNote };
}

module.exports = { fitCheck, scoreEase, IDEAL };

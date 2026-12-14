'use strict';
/** Sample preloved catalog. Each item is one-off (single size), with real-style
 * measurements a thrift seller would list. garmentUrl: public HTTPS image used
 * for live Clothsy try-on — replace with seller photos in production.
 * Sample images are clearly-labelled placeholders served by this app. */
const CATALOG = [
  { id: 'pd-001', title: 'Vintage Denim Jacket', category: 'outer', priceIdr: 185000, condition: 'Very good — light fade', seller: 'ThriftPalembang', measurements: { chest: 108, length: 64 }, color: '#3b5bdb' },
  { id: 'pd-002', title: 'Floral Midi Dress', category: 'dress', priceIdr: 120000, condition: 'Good — one repaired hem', seller: 'PrelovedSby', measurements: { chest: 96, waist: 78, length: 112 }, color: '#c2255c' },
  { id: 'pd-003', title: 'Striped Knit Sweater', category: 'top', priceIdr: 95000, condition: 'Very good', seller: 'ThriftPalembang', measurements: { chest: 102, length: 60 }, color: '#e8590c' },
  { id: 'pd-004', title: 'High-Waist Wide Trousers', category: 'bottom', priceIdr: 110000, condition: 'Good — minor pilling', seller: 'SecondStoryJkt', measurements: { waist: 74, length: 98 }, color: '#2b8a3e' },
  { id: 'pd-005', title: 'Batik Short-Sleeve Shirt', category: 'top', priceIdr: 85000, condition: 'Excellent', seller: 'PrelovedSby', measurements: { chest: 104, length: 70 }, color: '#7048e8' },
  { id: 'pd-006', title: 'Oversized Corduroy Overshirt', category: 'outer', priceIdr: 140000, condition: 'Good', seller: 'SecondStoryJkt', measurements: { chest: 118, length: 72 }, color: '#a61e4d' },
];
module.exports = { CATALOG };

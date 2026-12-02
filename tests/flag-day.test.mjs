import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const data = JSON.parse(readFileSync(new URL('../src/data/seasonal-products.json', import.meta.url), 'utf8'));
const byId = new Map(data.products.map((product) => [product.id, product]));

// Alam Round became 30 and 40 roses with 50 chocolates, at AED 389 and 489 (owner, 2 December 2026).
const PRICES = { 'alam-heart-uae-flag-roses': [['Small', 329], ['Medium', 429]], 'alam-round-uae-flag-roses': [['Small', 389], ['Medium', 489]] };

test('both Alam flag boxes have records at their own prices, delivered from 3 November (Flag Day)', () => {
  assert.equal(data.flagDay.length, 2);
  for (const id of data.flagDay) {
    const sizes = byId.get(id).sizes;
    assert.deepEqual(sizes.map((size) => [size.name, size.price]), PRICES[id], id);
    assert.deepEqual(data.deliveryRanges[id], { from: '2026-11-03', to: '2026-12-06' }, id);
    for (const size of sizes) assert.equal(size.compareAtPrice, Math.round(size.price / 0.9), `${id} ${size.name}`);
  }
});

test('English and Arabic lines match, SKUs are unique, and each box lists what it includes', () => {
  const skus = new Set();
  for (const id of data.flagDay) {
    const product = byId.get(id);
    assert.equal(product.composition.length, product.compositionAr.length, id);
    // Alam Round leaves out the colour-spraying note and includes 50 chocolates (owner, 2 December 2026).
    if (id === 'alam-round-uae-flag-roses') assert.match(product.composition.join(' '), /50 chocolates/, id);
    else assert.match(product.composition.join(' '), /colour-sprayed/, id);
    for (const size of product.sizes) { assert.ok(!skus.has(size.sku), size.sku); skus.add(size.sku); }
  }
});

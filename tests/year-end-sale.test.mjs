// Campaign dates, featured products and welcome offer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const { SALE_ROSE_BOUQUET_HANDLES, SALE_HANDLES, YEAR_END_SALE_MAX_DISCOUNT, isYearEndSale } = await import('../src/lib/year-end-sale.ts');
const { dubaiNow } = await import('../src/lib/delivery.ts');
const { discountPercent } = await import('../src/lib/discount.ts');
const { parseEnquiry } = await import('../src/lib/enquiry.ts');
const { OFFER_AMOUNT, OFFER_CODE } = await import('../src/lib/site.ts');
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('Year End Sale runs from 1 December to 11:59pm on 31 December, Dubai time', () => {
  const at = (iso) => isYearEndSale(dubaiNow(new Date(iso)).date);
  assert.equal(at('2026-11-30T23:59:00+04:00'), false);
  assert.equal(at('2026-12-01T00:00:00+04:00'), true);
  assert.equal(at('2026-12-31T23:59:00+04:00'), true);
  assert.equal(at('2027-01-01T00:00:00+04:00'), false);
});

test('every sale product exists once, and the six 51-rose bouquets come first', () => {
  const { products } = JSON.parse(read('src/data/collection.json'));
  const known = new Set(products.map((product) => product.id));
  const roseBouquets = products.filter((product) =>
    product.format === 'bouquet' && product.sizes[0]?.detail === '51 roses' && product.price === 239,
  ).map((product) => product.id);
  assert.deepEqual(SALE_HANDLES.filter((handle) => !known.has(handle)), []);
  assert.equal(new Set(SALE_HANDLES).size, SALE_HANDLES.length);
  assert.deepEqual(new Set(SALE_ROSE_BOUQUET_HANDLES), new Set(roseBouquets));
  assert.deepEqual(SALE_HANDLES.slice(0, SALE_ROSE_BOUQUET_HANDLES.length), [...SALE_ROSE_BOUQUET_HANDLES]);
});

test('the advertised sale discount matches the highest saving on a sale variant', () => {
  const { products } = JSON.parse(read('src/data/collection.json'));
  const saleSizes = products.filter((product) => SALE_HANDLES.includes(product.id)).flatMap((product) => product.sizes);
  assert.equal(Math.max(...saleSizes.map((size) => discountPercent(size.price, size.compareAtPrice))), YEAR_END_SALE_MAX_DISCOUNT);
});

test('the separate welcome offer is AED 10 and uses the usual sign-up', () => {
  assert.equal(OFFER_CODE, 'MAISON10');
  assert.equal(OFFER_AMOUNT, 10);
  assert.equal('campaign' in parseEnquiry({ kind: 'offer', campaign: 'year-end-sale', email: 'test@example.com' }).value, false);
  for (const file of ['src/lib/year-end-sale.ts', 'src/app/api/enquiry/route.ts', 'src/app/api/offer-cart/route.ts', '.env.example']) {
    assert.equal(/(?:NATIONAL_DAY|YEAR_END_SALE)_OFFER_CODE/.test(read(file)), false, file);
  }
});

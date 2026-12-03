// UAE National Day 2026: dates and products. It has no discount of its own: the welcome offer runs throughout.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const { NATIONAL_DAY_FLAG_HANDLES, NATIONAL_DAY_HANDLES, isNationalDay } = await import('../src/lib/national-day.ts');
const { dubaiNow } = await import('../src/lib/delivery.ts');
const { parseEnquiry } = await import('../src/lib/enquiry.ts');
const { OFFER_AMOUNT, OFFER_CODE } = await import('../src/lib/site.ts');
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('National Day runs from 1 December to 11:59pm on 6 December, Dubai time', () => {
  const at = (iso) => isNationalDay(dubaiNow(new Date(iso)).date);
  assert.equal(at('2026-11-30T23:59:00+04:00'), false);
  assert.equal(at('2026-12-01T00:00:00+04:00'), true);
  assert.equal(at('2026-12-06T23:59:00+04:00'), true);
  assert.equal(at('2026-12-07T00:00:00+04:00'), false);
});

test('every National Day piece exists once, and the flag pieces come first', () => {
  const known = new Set([...JSON.parse(read('src/data/collection.json')).products, ...JSON.parse(read('src/data/seasonal-products.json')).products].map((product) => product.id));
  assert.deepEqual(NATIONAL_DAY_HANDLES.filter((handle) => !known.has(handle)), []);
  assert.equal(new Set(NATIONAL_DAY_HANDLES).size, NATIONAL_DAY_HANDLES.length);
  assert.deepEqual(NATIONAL_DAY_HANDLES.slice(0, 3), [...NATIONAL_DAY_FLAG_HANDLES]);
});

test('the welcome offer is AED 10, and a National Day sign-up is an ordinary welcome sign-up', () => {
  assert.equal(OFFER_CODE, 'MAISON10');
  assert.equal(OFFER_AMOUNT, 10);
  assert.equal('campaign' in parseEnquiry({ kind: 'offer', campaign: 'national-day', email: 'test@example.com' }).value, false);
  for (const file of ['src/lib/national-day.ts', 'src/app/api/enquiry/route.ts', 'src/app/api/offer-cart/route.ts', '.env.example']) {
    assert.equal(/NATIONAL_DAY_OFFER_CODE/.test(read(file)), false, file);
  }
});

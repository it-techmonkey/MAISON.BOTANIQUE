// UAE National Day 2026: dates, products and the sign-up. Uses a placeholder code: the real one is only in the
// server setting NATIONAL_DAY_OFFER_CODE, because this repository is public and shoppers sign up to get it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test, { mock } from 'node:test';

process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN = 'test-maison.myshopify.com';
process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN = 'test-public';
process.env.SHOPIFY_FORMS_ADMIN_TOKEN = 'test-forms';
delete process.env.VERCEL;
// The route imports next/headers, which plain Node only finds with its extension.
registerHooks({ resolve: (specifier, context, next) => next(specifier === 'next/headers' ? 'next/headers.js' : specifier, context) });

const { NATIONAL_DAY_FLAG_HANDLES, NATIONAL_DAY_HANDLES, NATIONAL_DAY_STORAGE_KEY, isNationalDay, savedNationalDayCode } = await import('../src/lib/national-day.ts');
const { dubaiNow } = await import('../src/lib/delivery.ts');
const { parseEnquiry } = await import('../src/lib/enquiry.ts');
const { POST } = await import('../src/app/api/enquiry/route.ts');
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the offer runs from 1 December to 11:59pm on 6 December, Dubai time', () => {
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

test('a saved code is only used while the offer runs, and bad storage is ignored', () => {
  const stored = new Map();
  globalThis.localStorage = { getItem: (key) => stored.get(key) ?? null };
  try {
    assert.equal(savedNationalDayCode('2026-12-02'), '');
    stored.set(NATIONAL_DAY_STORAGE_KEY, JSON.stringify({ code: 'PLACEHOLDER' }));
    assert.equal(savedNationalDayCode('2026-12-02'), 'PLACEHOLDER');
    assert.equal(savedNationalDayCode('2026-12-07'), '');
    for (const bad of ['{', 'null', '{"code":5}']) { stored.set(NATIONAL_DAY_STORAGE_KEY, bad); assert.equal(savedNationalDayCode('2026-12-02'), ''); }
  } finally { delete globalThis.localStorage; }
});

test('only an offer sign-up can ask for the National Day offer', () => {
  const contact = { email: 'test@example.com', consent: true };
  assert.equal(parseEnquiry({ kind: 'offer', campaign: 'national-day', ...contact }).value.campaign, 'national-day');
  assert.equal(parseEnquiry({ kind: 'offer', campaign: 'other', ...contact }).value.campaign, '');
  assert.equal(parseEnquiry({ kind: 'newsletter', campaign: 'national-day', ...contact }).value.campaign, '');
});

test('the code is returned only after a saved sign-up, to new and returning customers, and never applied', async () => {
  const originalFetch = global.fetch;
  const tags = [];
  let ip = 0, existing = null, fail = false;
  global.fetch = async (_url, options) => {
    const { query, variables } = JSON.parse(options.body);
    if (fail) throw new Error('Shopify is unavailable');
    assert.equal(/Welcome/.test(query), false, 'no first-order check and no personal code');
    if (query.includes('query FormCustomer')) return Response.json({ data: { customer: existing } });
    if (query.includes('mutation FormCustomerCreate')) { tags.push(variables.input.tags); return Response.json({ data: { customerCreate: { customer: { id: 'new' }, userErrors: [] } } }); }
    if (query.includes('mutation FormCustomerTags')) { tags.push(variables.tags); return Response.json({ data: { tagsAdd: { userErrors: [] } } }); }
    throw new Error(`Unexpected request: ${query.slice(0, 60)}`);
  };
  const signUp = () => POST(new Request('https://example.com/api/enquiry', {
    method: 'POST', headers: { 'x-forwarded-for': `198.51.100.${++ip}` },
    body: JSON.stringify({ kind: 'offer', campaign: 'national-day', email: 'test@example.com', consent: false }),
  }));
  mock.method(console, 'error', () => {});
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-02T12:00:00+04:00') });
  try {
    delete process.env.NATIONAL_DAY_OFFER_CODE;
    const unset = await signUp();
    assert.equal(unset.status, 503);
    assert.equal('code' in await unset.json(), false);
    assert.deepEqual(tags, [], 'nobody is signed up for a code we cannot give');

    process.env.NATIONAL_DAY_OFFER_CODE = 'PLACEHOLDER';
    const fresh = await signUp();
    assert.equal((await fresh.json()).code, 'PLACEHOLDER');
    assert.equal(fresh.headers.get('set-cookie'), null);
    existing = { id: 'returning', emailMarketingConsent: null };
    assert.equal((await (await signUp()).json()).code, 'PLACEHOLDER');
    assert.deepEqual(tags, [['national-day-offer', 'website'], ['national-day-offer', 'website']]);

    fail = true;
    const failed = await signUp();
    assert.equal(failed.status, 502);
    assert.equal('code' in await failed.json(), false);
    fail = false;

    mock.timers.setTime(new Date('2026-12-07T00:00:00+04:00').getTime());
    const ended = await signUp();
    assert.equal(ended.status, 410);
    assert.equal('code' in await ended.json(), false);
  } finally {
    mock.timers.reset();
    mock.restoreAll();
    global.fetch = originalFetch;
    delete process.env.NATIONAL_DAY_OFFER_CODE;
  }
});

test('browser code never reads the server setting that holds the code', () => {
  for (const file of ['src/lib/national-day.ts', 'src/components/store/LaunchOffer.tsx', 'src/components/store/NationalDay.tsx', 'src/components/store/SiteHeader.tsx', 'src/components/store/ShopSheets.tsx', 'src/components/Turntable.tsx']) {
    assert.equal(/process\.env\.\w*NATIONAL_DAY/.test(read(file)), false, file);
  }
});

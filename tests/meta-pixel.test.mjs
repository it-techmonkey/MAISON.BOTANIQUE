import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NEXT_PUBLIC_META_PIXEL_ID = '123456789';
const scripts = [];
const storage = new Map();
const server = [];
const page = 'https://www.maisonbotaniqueflowers.com/shop/aimee?fbclid=AbC-123';
globalThis.window = { location: { href: page, search: '?fbclid=AbC-123' } };
globalThis.document = {
  cookie: 'other=1; _fbp=fb.1.1700000000000.987654',
  createElement: () => ({}),
  head: { appendChild: (script) => scripts.push(script) },
};
globalThis.sessionStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
globalThis.fetch = async (path, options) => { server.push({ path, ...options, body: JSON.parse(options.body) }); };

const { metaTrack, metaProduct, metaCheckout, setMetaConsent, rememberMetaClickId, withMetaClickId, metaCartAttributes, metaContentId } = await import('../src/lib/analytics/meta-pixel.ts');
const { metaServerEvent } = await import('../src/lib/analytics/meta-capi.ts');

const product = { id: 'aimee', name: 'Aimée', currencyCode: 'AED', sizes: [] };
const grand = { name: 'Grand', price: 590, variantId: 'gid://shopify/ProductVariant/4455' };
const addToCart = { content_ids: ['4455'], content_type: 'product', content_name: 'Aimée', value: 1180, currency: 'AED' };
const checkout = { content_ids: ['4455'], content_type: 'product', num_items: 3, value: 1180, currency: 'AED' };

test('Meta events wait for consent, then load the pixel once and send in order', () => {
  rememberMetaClickId();
  metaTrack('PageView');
  metaProduct('AddToCart', product, grand, 2);
  metaProduct('ViewContent', product, { price: 100, variantId: null }, 1);
  assert.equal(window.fbq, undefined);
  assert.equal(server.length, 0);
  // The click ID is kept for the checkout link and the cart before consent is known.
  assert.equal(withMetaClickId('https://shop.maisonbotaniqueflowers.com/cart/c/1'), 'https://shop.maisonbotaniqueflowers.com/cart/c/1?fbclid=AbC-123');

  setMetaConsent(true);
  metaCheckout([{ quantity: 2, size: grand }, { quantity: 1, size: null }], 1180, 'AED');

  assert.deepEqual(window.fbq.queue.map((call) => call.slice(0, 3)), [
    ['init', '123456789'],
    ['track', 'PageView', {}],
    ['track', 'AddToCart', addToCart],
    ['trackCustom', 'ProceedToCheckout', checkout],
  ]);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://connect.facebook.net/en_US/fbevents.js');
  assert.equal(window.fbq.disablePushState, true);
  assert.equal(window.fbq.allowDuplicatePageViews, true);
  assert.equal(withMetaClickId('https://shop.maisonbotaniqueflowers.com/cart/c/1?key=x'), 'https://shop.maisonbotaniqueflowers.com/cart/c/1?key=x&fbclid=AbC-123');
});

test('Each pixel event has a server copy with the same event ID', () => {
  const pixel = window.fbq.queue.slice(1);
  assert.deepEqual(server.map((call) => [call.path, call.keepalive, call.body.event]), pixel.map((call) => ['/api/meta-events', true, call[1]]));
  assert.deepEqual(server.map((call) => call.body.id), pixel.map((call) => call[3].eventID));
  assert.equal(new Set(server.map((call) => call.body.id)).size, 3);
  assert.equal(server[0].body.url, page);
  assert.equal(server[0].body.fbp, 'fb.1.1700000000000.987654');
  assert.match(server[0].body.fbc, /^fb\.1\.\d+\.AbC-123$/);
});

test('The server forwards only our events, from our pages, with listed fields', () => {
  const request = { origin: 'https://www.maisonbotaniqueflowers.com', ip: '203.0.113.7, 10.0.0.1', userAgent: 'Test browser' };
  const sent = server[1].body;
  const event = metaServerEvent({ ...sent, params: { ...sent.params, email: 'a@b.com' }, em: 'a@b.com' }, request);
  assert.deepEqual(JSON.parse(JSON.stringify(event)), {
    event_name: 'AddToCart',
    event_id: sent.id,
    event_time: sent.time,
    event_source_url: page,
    action_source: 'website',
    user_data: { client_user_agent: 'Test browser', client_ip_address: '203.0.113.7', fbp: sent.fbp, fbc: sent.fbc },
    custom_data: addToCart,
  });
  assert.equal(metaServerEvent({ ...sent, event: 'Purchase' }, request), null);
  assert.equal(metaServerEvent({ ...sent, url: 'https://example.com/' }, request), null);
  assert.equal(metaServerEvent({ ...sent, id: undefined }, request), null);
  assert.equal(metaServerEvent(null, request), null);
  assert.equal(metaServerEvent({ ...sent, time: 5 }, request, 2_000_000_000).event_time, 2_000_000_000);
});

test('Meta events are dropped when marketing is not allowed', () => {
  const sent = window.fbq.queue.length;
  const copies = server.length;
  setMetaConsent(null);
  metaTrack('PageView');
  setMetaConsent(false);
  metaTrack('PageView');
  assert.equal(window.fbq.queue.length, sent);
  assert.equal(server.length, copies);
  assert.equal(metaContentId('gid://shopify/ProductVariant/42'), '42');
});

test('Meta IDs go on the cart whatever the consent says, and only the ones that are known', () => {
  for (const consent of [null, false, true]) {
    setMetaConsent(consent);
    assert.equal(withMetaClickId('https://shop.maisonbotaniqueflowers.com/c'), 'https://shop.maisonbotaniqueflowers.com/c?fbclid=AbC-123');
    const attributes = Object.fromEntries(metaCartAttributes().map(({ key, value }) => [key, value]));
    assert.deepEqual(Object.keys(attributes), ['_fbc', '_fbp', '_fbclid']);
    assert.match(attributes._fbc, /^fb\.1\.\d+\.AbC-123$/);
    assert.equal(attributes._fbp, 'fb.1.1700000000000.987654');
    assert.equal(attributes._fbclid, 'AbC-123');
  }
  // The pixel's own _fbc cookie wins; with no ad click and no cookie nothing is sent, so an older value on the cart stays.
  document.cookie = '_fbc=fb.1.1700000001111.FromCookie; _fbp=fb.1.1700000000000.987654';
  assert.equal(metaCartAttributes().find(({ key }) => key === '_fbc').value, 'fb.1.1700000001111.FromCookie');
  document.cookie = 'other=1';
  storage.clear();
  assert.deepEqual(metaCartAttributes(), []);
  assert.equal(withMetaClickId('https://shop.maisonbotaniqueflowers.com/c'), 'https://shop.maisonbotaniqueflowers.com/c');
});

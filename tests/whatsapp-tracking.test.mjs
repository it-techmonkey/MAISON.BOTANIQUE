// WhatsApp order tracking: what PostHog and Meta receive when "Order on WhatsApp" is tapped.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

process.env.NEXT_PUBLIC_META_PIXEL_ID = '123456789';
process.env.NEXT_PUBLIC_POSTHOG_KEY = 'phc_test';
const storage = new Map();
const server = [];
globalThis.window = { location: { href: 'https://www.maisonbotaniqueflowers.com/shop', search: '' } };
globalThis.document = { cookie: '_fbp=fb.1.1700000000000.987654', createElement: () => ({}), head: { appendChild: () => {} }, referrer: '' };
globalThis.sessionStorage = { getItem: (key) => storage.get(`s:${key}`) ?? null, setItem: (key, value) => storage.set(`s:${key}`, value) };
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
globalThis.fetch = async (path, options) => { server.push({ path, body: JSON.parse(options.body) }); };

// posthog-js needs a browser to load, so a recorder stands in for it.
const sent = [];
globalThis.__posthog = { __loaded: true, capture: (event, properties, options) => sent.push({ event, properties, options }) };
registerHooks({ resolve: (specifier, context, next) => specifier === 'posthog-js' ? { url: 'data:text/javascript,export default globalThis.__posthog', shortCircuit: true } : next(specifier, context) });
const { trackContactClicked, trackWhatsAppOrderClicked } = await import('../src/lib/analytics/track.ts');
const { setMetaConsent } = await import('../src/lib/analytics/meta-pixel.ts');
const { metaServerEvent } = await import('../src/lib/analytics/meta-capi.ts');

const grand = { name: 'Grand', variantId: 'gid://shopify/ProductVariant/4455' };
const lines = [
  { product: { id: 'aimee', shopifyId: 'gid://shopify/Product/1' }, size: grand, sizeName: 'Grand', name: 'Aimée', category: 'Roses', unitPrice: { amount: 590, currencyCode: 'AED' }, quantity: 2, note: 'Private words', handle: 'aimee' },
  { product: null, size: null, sizeName: 'Signature', name: 'Other', category: '', unitPrice: { amount: 239, currencyCode: 'AED' }, quantity: 1, note: '', handle: 'other' },
];
const request = { origin: 'https://www.maisonbotaniqueflowers.com', ip: '203.0.113.7', userAgent: 'Mozilla/5.0' };

test('tapping Order on WhatsApp records the bag, the delivery choice and the visit source, and nothing private', () => {
  storage.set('mb-source-v1', JSON.stringify({ source: 'facebook', medium: 'paid_social', campaign: 'year-end', content: null, landing: '/shop', at: new Date().toISOString() }));
  setMetaConsent(true);
  trackWhatsAppOrderClicked(lines, 1419, 'AED', null, { date: '2999-01-01', slotId: '09-12' }, 'bag');
  const event = sent.find((item) => item.event === 'WhatsApp Order Clicked');
  assert.ok(event, 'PostHog got the event');
  assert.equal(event.options.transport, 'sendBeacon');
  assert.equal(event.properties.value, 1419);
  assert.equal(event.properties.item_count, 3);
  assert.equal(event.properties.location, 'bag');
  assert.equal(event.properties.has_delivery_schedule, true);
  assert.equal(event.properties.order_source, 'facebook');
  assert.equal(event.properties.order_source_campaign, 'year-end');
  assert.equal(event.properties.products[0].has_gift_note, true);
  assert.equal(JSON.stringify(event.properties).includes('Private words'), false, 'the gift note is never sent');
});

test('Meta gets a Lead with the bag value, and the server copy is allowed through', () => {
  const lead = server.find((item) => item.body.event === 'Lead');
  assert.ok(lead, 'the Conversions API copy was sent');
  assert.deepEqual(lead.body.params, { content_ids: ['4455'], content_type: 'product', content_name: 'WhatsApp order', num_items: 3, value: 1419, currency: 'AED' });
  const forwarded = metaServerEvent(lead.body, request);
  assert.equal(forwarded.event_name, 'Lead');
  assert.equal(forwarded.custom_data.value, 1419);
  assert.equal(forwarded.custom_data.content_name, 'WhatsApp order');
});

test('other WhatsApp links say what they are for; only questions count as a Meta Contact', () => {
  sent.length = 0; server.length = 0;
  trackContactClicked('whatsapp', 'whatsapp_float', 'general');
  trackContactClicked('whatsapp', 'bag', 'order');
  trackContactClicked('whatsapp', 'page');
  trackContactClicked('email', 'page');
  assert.deepEqual(sent.map((item) => [item.properties.channel, item.properties.intent]), [['whatsapp', 'general'], ['whatsapp', 'order'], ['whatsapp', 'general'], ['email', undefined]]);
  assert.deepEqual(server.map((item) => item.body.event), ['Contact', 'Contact']);
  assert.equal(metaServerEvent(server[0].body, request).event_name, 'Contact');
});

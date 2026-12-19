// Every product in the bundled catalogue (src/data/collection.json), and the
// delivery-fee wording shown across the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const { products } = JSON.parse(readFileSync(new URL('src/data/collection.json', root), 'utf8'));
const { discountPercent } = await import('../src/lib/discount.ts');

const ARABIC = /[؀-ۿ]/;
const TIERS = /\b(Signature|Grand|Luxe)\b/;

// Non-flower gifts that still carry Signature/Grand/Luxe sizes ("double/triple
// the quantity"). The owner rule is that only flowers scale; these are
// PENDING AN OWNER DECISION (fix the sizes, or tag the flowers they contain).
// Do not add to this list without the owner's approval; remove entries once fixed.
const PENDING_TIER_EXCEPTIONS = new Set([
  'patisserie-chocolate-bouquet-cake-and-teddy',
  'cocoa-chocolate-bouquet-with-small-teddy',
  'truffle-chocolate-bouquet-and-teddy',
  'gilded-box-of-6-ferrero-rocher',
  'hazel-ferrero-rocher-bouquet',
  'gala-box-of-24-ferrero-rocher',
  'bluebird-blue-flowers-teddy-and-ferrero-rocher', // has flowers, but none are tagged
  'honeybear-teddy-with-16-ferrero-rocher',
  'celebration-pink-teddy-cake-and-balloons',
  'frosting-pink-teddy-cake-and-chocolate',
  'larkspur-blue-delphinium-and-pistachio-chocolates', // delphinium is not a tagged flower family
  'tropique-tropical-fruit-basket',
]);

const problems = (check) => products.flatMap((product) => {
  const found = check(product);
  return found ? [`${product.name} (${product.id}): ${found}`] : [];
});
const none = (list, message) => assert.deepEqual(list, [], `${message}\n  ${list.join('\n  ')}`);

test('catalogue is present and handles are unique', () => {
  assert.ok(products.length > 0);
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  assert.equal(new Set(products.flatMap((p) => p.sizes.map((s) => s.sku))).size, products.flatMap((p) => p.sizes).length);
});

test('every product and size has a positive price; the card price is the lowest size', () => {
  none(problems((p) => (p.sizes.length ? '' : 'no sizes')), 'products without sizes');
  none(problems((p) => p.sizes.filter((s) => !(Number.isFinite(s.price) && s.price > 0)).map((s) => s.name).join(', ')), 'sizes without a valid price');
  none(problems((p) => (p.price === Math.min(...p.sizes.map((s) => s.price)) ? '' : `card price ${p.price}`)), 'card price is not the lowest size');
});

test('every selling and struck price ends in 9, or in 5 where it already did (owner, 7 Dec 2026)', () => {
  const ends = (n) => n % 10 === 9 || n % 10 === 5;
  none(problems((p) => p.sizes.filter((s) => !ends(s.price)).map((s) => `${s.name} ${s.price}`).join(', ')), 'selling prices not ending in 9 or 5');
  none(problems((p) => p.sizes.filter((s) => s.compareAtPrice != null && !ends(s.compareAtPrice)).map((s) => `${s.name} struck ${s.compareAtPrice}`).join(', ')), 'struck prices not ending in 9 or 5');
  const { products: seasonal } = JSON.parse(readFileSync(new URL('src/data/seasonal-products.json', root), 'utf8'));
  const odd = seasonal.filter((p) => p.id.startsWith('marigold') || ['brass-lota-posy', 'flower-rangoli-tray'].includes(p.id))
    .flatMap((p) => p.sizes.filter((s) => !ends(s.price) || !ends(s.compareAtPrice)).map((s) => `${s.sku} ${s.price}/${s.compareAtPrice}`));
  assert.deepEqual(odd, [], 'marigold prices not ending in 9');
});

test('every struck price is above the selling price and shows an off tag', () => {
  none(problems((p) => p.sizes
    .filter((s) => s.compareAtPrice != null && !(s.compareAtPrice > s.price))
    .map((s) => `${s.name} ${s.price} vs struck ${s.compareAtPrice}`).join(', ')), 'struck price not above price');
  none(problems((p) => (p.compareAtPrice != null && !(p.compareAtPrice > p.price) ? `card ${p.price} vs ${p.compareAtPrice}` : '')), 'card struck price not above price');
  // SaleTag hides savings under 5%, which would leave a struck price with no tag.
  none(problems((p) => p.sizes
    .filter((s) => s.compareAtPrice != null && discountPercent(s.price, s.compareAtPrice) < 5)
    .map((s) => s.name).join(', ')), 'struck price too close to price for a tag');
});

test('every product has an image and a small image that exist in public/', () => {
  none(problems((p) => [p.image, p.imageSmall]
    .filter((path) => !path || !existsSync(new URL(`public${path}`, root))).join(', ')), 'missing image files');
});

test('every product has an Arabic name, and every size has an Arabic label', () => {
  none(problems((p) => (ARABIC.test(p.nameAr ?? '') ? '' : `nameAr "${p.nameAr}"`)), 'products without an Arabic name');
  none(problems((p) => p.sizes.filter((s) => !s.nameAr?.trim()).map((s) => s.name).join(', ')), 'sizes without an Arabic label');
});

test('only flowers have Signature/Grand/Luxe sizes (gifts, chocolates and teddies stay fixed)', () => {
  const scaled = (p) => p.sizes.length > 1 && p.sizes.some((s) => TIERS.test(s.name));
  none(problems((p) => (scaled(p) && !p.flowers.length && !PENDING_TIER_EXCEPTIONS.has(p.id) ? p.sizes.map((s) => s.name).join(' / ') : '')),
    'non-flower products with Signature/Grand/Luxe sizes (owner rule: only flowers scale)');
  const stale = [...PENDING_TIER_EXCEPTIONS].filter((id) => {
    const product = products.find((p) => p.id === id);
    return !product || !scaled(product) || product.flowers.length;
  });
  assert.deepEqual(stale, [], 'fixed or removed: take these off PENDING_TIER_EXCEPTIONS');
});

test('delivery fee wording matches the owner rule everywhere it appears (free in Dubai, AED 65 elsewhere, no minimum order)', () => {
  // Fees are charged by Shopify shipping rates, not by site code. This guards the copy.
  const files = [
    'src/components/store/SiteFooter.tsx', 'src/components/store/Residences.tsx',
    'src/app/(store)/delivery/page.tsx', 'src/app/(store)/faq/page.tsx'
  ];
  for (const file of files) {
    const text = readFileSync(new URL(file, root), 'utf8');
    assert.match(text, /free in Dubai/i, `${file}: English Dubai fee`);
    assert.match(text, /AED 65 elsewhere in the UAE/, `${file}: English UAE fee`);
    assert.doesNotMatch(text, /AED 250|AED 499|minimum order/i, `${file}: no minimum order`);
    assert.match(text, /مجاني في دبي/, `${file}: Arabic Dubai fee`);
    assert.match(text, /٦٥ درهماً في بقية الإمارات/, `${file}: Arabic UAE fee`);
    assert.doesNotMatch(text, /٢٥٠ درهماً|٤٩٩ درهماً/, `${file}: no Arabic minimum order`);
  }
  // No page may promise another figure for delivery, and the retired AED 35 fee and AED 65-in-Dubai must be gone.
  const everywhere = ['src/lib/growth-content.ts', 'src/components/store/ShopSheets.tsx', 'src/components/store/SiteHeader.tsx', ...files]
    .map((file) => readFileSync(new URL(file, root), 'utf8')).join('\n');
  const other = [...everywhere.matchAll(/AED (\d+)[^.\n]{0,40}(?:delivery|Dubai|UAE|emirates)/gi)].map((m) => m[1]).filter((n) => n !== '65');
  assert.deepEqual(other, []);
  assert.doesNotMatch(everywhere, /AED 35|35 درهم|٣٥ درهم|AED 65 in Dubai|٦٥ درهماً في دبي/);
});

test('one shared set of delivery fees: free in Dubai, AED 65 elsewhere with no minimum order, worded from the same constants', async () => {
  const site = await import('../src/lib/site.ts');
  const { DELIVERY_FEES, FREE_DELIVERY } = site;
  assert.equal('MIN_ORDER_OTHER_EMIRATES' in site, false); // no minimum order anywhere
  assert.equal(DELIVERY_FEES.dubai, 0);
  assert.equal(DELIVERY_FEES.otherEmirates, 65);
  assert.match(FREE_DELIVERY.sentence.en, /free in Dubai and AED 65 elsewhere/);
  assert.doesNotMatch(FREE_DELIVERY.sentence.en + FREE_DELIVERY.withOthers.en, /AED 250|AED 499|minimum/i);
  assert.match(FREE_DELIVERY.withOthers.en, /AED 65/);
});

test('a Shopify card photo has a 720 px step between the 480 and full-size files, local ones keep two', async () => {
  const { cardImageSrcSet } = await import('../src/lib/product-image.ts');
  assert.equal(
    cardImageSrcSet({ imageSmall: 'https://cdn/x_480x.webp', imageMedium: 'https://cdn/x_720x.webp', image: 'https://cdn/x_1200x.webp' }),
    'https://cdn/x_480x.webp 480w, https://cdn/x_720x.webp 720w, https://cdn/x_1200x.webp 1200w',
  );
  assert.equal(cardImageSrcSet({ imageSmall: '/collection/a-480.webp', image: '/collection/a-960.webp' }), '/collection/a-480.webp 480w, /collection/a-960.webp 960w');
});

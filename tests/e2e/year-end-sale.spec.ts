// Area: Year End Sale (hero, band, page, links and the welcome offer during the event). The date is fixed
// in each test, so these also pass after the event. Nothing is submitted.
import { test, expect, openProduct, addToBag, openBag, expectNoHorizontalScroll } from './fixtures';

const during = new Date('2026-12-02T10:00:00+04:00');
const after = new Date('2027-01-01T10:00:00+04:00');
const roseBouquets = ['Aimée', 'Eloise', 'Nacre', 'Aveline', 'Rosamund', 'Ines'];

test('home: the same three 51-rose bouquets in the hero and sale band', async ({ page }) => {
  const featuredBouquets = roseBouquets.slice(0, 3);
  await page.clock.setFixedTime(during);
  await page.goto('/');
  await expect(page.locator('#turntable h1')).toHaveText('Year End Sale');
  await expect(page.locator('#turntable .tt-intro__sub')).toHaveText('Up to 65% off');
  await expect(page.locator('#turntable .tt-dot')).toHaveCount(3);
  for (const [index, name] of featuredBouquets.entries()) {
    await expect(page.locator('#turntable .tt-dot').nth(index)).toHaveAttribute('aria-label', new RegExp(`^${name}`));
  }
  await expect(page.locator('.sale .mbc-piece h3')).toHaveText(featuredBouquets);
  await expect(page.locator('.sale .sale-cta')).toHaveAttribute('href', '/year-end-sale');
  await expect(page.locator('.offer-bar')).toHaveAttribute('aria-label', /Year End Sale · Up to 65% off.*Welcome offer · AED 10 off your first order/);
  const occasionTile = page.locator('#occasions .hs-occasions a').first();
  await expect(occasionTile).toHaveAttribute('href', '/year-end-sale');
  const occasionPhoto = occasionTile.locator('img');
  await expect(occasionPhoto).toHaveAttribute('src', /aveline-red-pink-and-white-rose-bouquet-480\.webp/);
  await occasionPhoto.scrollIntoViewIfNeeded();
  await expect.poll(() => occasionPhoto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('#site-footer').getByRole('link', { name: 'Year End Sale', exact: true })).toHaveAttribute('href', '/year-end-sale');
  await expect(page.locator('.mbc-piece .first-order, #shop .first-order')).toHaveCount(0);
  await page.locator('.sale .mbc-add').first().click();
  await expect(page.locator('.ll-shop-panel--quickadd .qa-size.is-selected')).toContainText('51 roses');
});

test('the sale page overlays the offer on the floral cover and shows every product in one grid', async ({ page }) => {
  await page.clock.setFixedTime(during);
  for (const legacyPath of ['/flag-day', '/national-day']) {
    await page.goto(legacyPath);
    await expect(page).toHaveURL(/\/year-end-sale$/);
  }
  await expect(page).toHaveTitle(/Year End Sale/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/year-end-sale$/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Up to 65% off selected flowers and gifts/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/assets\/dark-editorial-concept.jpg$/);
  await expect(page.locator('.sale-grid')).toHaveCount(1);
  const hero = page.getByRole('region', { name: 'Year End Sale' });
  await expect(hero.getByText('Up to 65% off', { exact: true })).toBeVisible();
  const cover = hero.getByRole('img', { name: /roses with white orchids/ });
  await expect(cover).toBeVisible();
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const heading = await hero.getByRole('heading', { level: 1 }).boundingBox();
  const photo = await cover.boundingBox();
  expect(heading!.y).toBeGreaterThan(photo!.y);
  expect(heading!.y + heading!.height).toBeLessThan(photo!.y + photo!.height);
  const pieces = page.locator('.sale-grid .mbc-piece');
  await expect(pieces).toHaveCount(14);
  await expect(pieces.locator('h3').filter({ hasText: /Alam|Watan/ })).toHaveCount(0);
  await expect(page.locator('.sale-grid > .mbc-piece:nth-child(-n+6) h3')).toHaveText(roseBouquets);
  await expect(page.locator('main h2')).toHaveCount(0);
  await expect(page.locator('.sale-grid .first-order')).toHaveCount(0);
  await hero.getByRole('link', { name: 'Shop the sale' }).click();
  await expect(page).toHaveURL(/#sale-products$/);
  await expect(page.locator('#sale-products .mbc-piece').first()).toBeInViewport();
});

test('on a phone the product section starts below the sale banner and the button stays whole', async ({ page }) => {
  await page.clock.setFixedTime(during);
  for (const width of [320, 390, 600]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/year-end-sale');
    const hero = page.locator('.sale-hero');
    const button = hero.getByRole('link', { name: 'Shop the sale' });
    await expect(button).toBeVisible();
    const [h, b, grid] = await Promise.all([hero.boundingBox(), button.boundingBox(), page.locator('#sale-products').boundingBox()]);
    expect(b!.y + b!.height, `${width}px: the button ends inside the banner`).toBeLessThanOrEqual(h!.y + h!.height);
    expect(grid!.y, `${width}px: the products start below the banner`).toBeGreaterThanOrEqual(h!.y + h!.height);
  }
});

test('during the sale the bag offers the welcome sign-up, and an old code is ignored', async ({ page }) => {
  const offerCalls: unknown[] = [];
  await page.route('**/api/offer-cart', (route) => { offerCalls.push(route.request().postDataJSON()); return route.fulfill({ json: { applied: false } }); });
  await page.clock.setFixedTime(during);
  await page.addInitScript(() => localStorage.setItem('mb-launch-offer-v1', JSON.stringify({ code: 'OLD-CODE' })));
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await bag.getByRole('button', { name: 'Get AED 10 off your first order' }).click();
  await expect(page.getByRole('dialog', { name: 'AED 10 off your first order' })).toBeVisible();
  expect(offerCalls).toEqual([]);
});

test('Alam boxes can be delivered until Sunday 6 December', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+04:00'));
  await openProduct(page, 'alam-heart-uae-flag-roses');
  await expect(page.locator('.dl-picker-product')).toContainText('Sun 6 Dec');
  await expect(page.locator('.first-order')).toHaveCount(0); // seasonal pieces carry no welcome price
});

test('after 31 December the usual hero and welcome offer return', async ({ page }) => {
  await page.clock.setFixedTime(after);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Beautiful flowers\.\s*Thoughtfully delivered\./ }).first()).toBeVisible();
  await expect(page.locator('.sale')).toHaveCount(0);
  await expect(page.locator('a[href="/year-end-sale"]')).toHaveCount(0);
  await expect(page.locator('.offer-bar')).toHaveAttribute('aria-label', /AED 10 off your first order/);
  await expect(page.locator('.offer-bar__sale')).toHaveCount(0);
  await page.goto('/year-end-sale');
  await expect(page.locator('main')).toContainText('Our Year End Sale has ended.');
});

for (const locale of ['en', 'ar']) {
  for (const width of [1440, 414, 390, 360, 320]) {
    test(`Year End Sale fits ${width}px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.clock.setFixedTime(during);
      for (const path of ['/', '/year-end-sale']) {
        await page.goto(`${path}?lang=${locale}`);
        await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
        await expect(page.getByRole('heading', { level: 1, name: locale === 'ar' ? 'تخفيضات نهاية العام' : 'Year End Sale' })).toBeVisible();
        const offer = locale === 'ar' ? 'خصم يصل إلى ٦٥٪' : 'Up to 65% off';
        await expect(page.locator('.offer-bar__sale').first()).toContainText(offer);
        await expect(page.locator('.sale .fd-tagline')).toHaveText(offer);
        if (path === '/') await expect(page.locator('#turntable .tt-intro__sub')).toHaveText(offer);
        await expect(page.locator('.sale .sale-cta')).toBeVisible();
        await expectNoHorizontalScroll(page, `${path} in ${locale}`);
      }
    });
  }
}

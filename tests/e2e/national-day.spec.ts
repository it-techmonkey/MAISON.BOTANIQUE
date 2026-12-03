// Area: UAE National Day 2026 (hero, band, page, links and the welcome offer during the event). The date is fixed
// in each test, so these also pass after the event. Nothing is submitted.
import { test, expect, openProduct, addToBag, openBag, useEarliestDelivery, expectNoHorizontalScroll } from './fixtures';

const during = new Date('2026-12-02T10:00:00+04:00');
const after = new Date('2026-12-07T10:00:00+04:00');

test('home: three flag pieces in the hero, then the band, ribbon and links', async ({ page }) => {
  await page.clock.setFixedTime(during);
  await page.goto('/');
  await expect(page.locator('#turntable h1')).toHaveText(/One nation,\s*in bloom\./);
  await expect(page.locator('#turntable .tt-dot')).toHaveCount(3);
  for (const [index, name] of ['Alam Round', 'Alam Heart', 'Watan'].entries()) {
    await expect(page.locator('#turntable .tt-dot').nth(index)).toHaveAttribute('aria-label', new RegExp(`^${name}`));
  }
  await expect(page.locator('.nd .mbc-piece')).toHaveCount(3);
  await expect(page.locator('.nd .nd-cta')).toHaveCSS('background-color', 'rgb(245, 242, 235)');
  await expect(page.locator('.offer-bar')).toHaveAttribute('aria-label', /Eid Al Etihad.*AED 10 off your first order/);
  await expect(page.locator('#occasions .hs-occasions a').first()).toHaveAttribute('href', '/national-day');
  await expect(page.locator('#site-footer a[href="/national-day"]')).toHaveCount(1);
  await expect(page.locator('.mbc-piece .first-order, #shop .first-order')).toHaveCount(0);
});

test('the National Day page overlays the offer on the cover photo and shows every piece in one grid', async ({ page }) => {
  await page.clock.setFixedTime(during);
  await page.goto('/flag-day');
  await expect(page).toHaveURL(/\/national-day$/);
  await expect(page.locator('.nd-grid')).toHaveCount(1);
  const hero = page.getByRole('region', { name: 'One nation, in bloom.' });
  const cover = hero.getByRole('img', { name: /UAE flag rose boxes/ });
  await expect(cover).toBeVisible();
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const heading = await hero.getByRole('heading', { level: 1 }).boundingBox();
  const photo = await cover.boundingBox();
  expect(heading!.y).toBeGreaterThan(photo!.y);
  expect(heading!.y + heading!.height).toBeLessThan(photo!.y + photo!.height);
  await expect(page.locator('.nd-grid .mbc-piece')).toHaveCount(12);
  await expect(page.locator('main h2')).toHaveCount(0);
  await expect(page.locator('.nd-grid .first-order')).toHaveCount(0);
  await hero.getByRole('button', { name: 'Get AED 10 off' }).click();
  await expect(page.getByRole('dialog', { name: 'AED 10 off your first order' })).toBeVisible();
});

test('during National Day the bag offers the welcome sign-up, and an old code is ignored', async ({ page }) => {
  const offerCalls: unknown[] = [];
  await page.route('**/api/offer-cart', (route) => { offerCalls.push(route.request().postDataJSON()); return route.fulfill({ json: { applied: false } }); });
  await page.clock.setFixedTime(during);
  await page.addInitScript(() => localStorage.setItem('mb-launch-offer-v1', JSON.stringify({ code: 'OLD-CODE' })));
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.getByRole('button', { name: 'Get AED 10 off your first order' })).toBeVisible();
  expect(offerCalls).toEqual([]);
});

test('Alam boxes can be delivered until Sunday 6 December', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+04:00'));
  await openProduct(page, 'alam-heart-uae-flag-roses');
  await expect(page.locator('.dl-picker-product')).toContainText('Sun 6 Dec');
  await expect(page.locator('.first-order')).toHaveCount(0); // seasonal pieces carry no welcome price
});

test('after 6 December the usual hero and welcome offer return', async ({ page }) => {
  await page.clock.setFixedTime(after);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Beautiful flowers\.\s*Thoughtfully delivered\./ }).first()).toBeVisible();
  await expect(page.locator('.nd')).toHaveCount(0);
  await expect(page.locator('a[href="/national-day"]')).toHaveCount(0);
  await expect(page.locator('.offer-bar')).toHaveAttribute('aria-label', /AED 10 off your first order/);
  await page.goto('/national-day');
  await expect(page.locator('main')).toContainText('Our National Day collection has closed.');
});

for (const locale of ['en', 'ar']) {
  for (const width of [1440, 414, 390, 360, 320]) {
    test(`National Day fits ${width}px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.clock.setFixedTime(during);
      for (const path of ['/', '/national-day']) {
        await page.goto(`${path}?lang=${locale}`);
        await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
        await expect(page.locator('.nd .nd-cta')).toBeVisible();
        await expectNoHorizontalScroll(page, `${path} in ${locale}`);
      }
    });
  }
}

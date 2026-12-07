// Seasonal pieces: once a season's delivery window has ended the pieces are hidden, not left on the shop as unorderable.
// Halloween ended 1 Nov and the Alam flag boxes 6 Dec 2026 (owner: hide them, 7 Dec 2026). The marigold pieces stay as ordinary products.
import { test, expect } from './fixtures';

const ENDED = ['pumpkin-and-pralines', 'the-pumpkin-basket', 'jack-o-bloom', 'the-midnight-pumpkin', 'alam-heart-uae-flag-roses', 'alam-round-uae-flag-roses'];

test('seasonal pieces whose season has ended are not on the shop, and their addresses go to the shop', async ({ page, request }) => {
  await page.goto('/shop');
  await expect(page.locator('.mbc-piece').first()).toBeVisible();
  for (const handle of ENDED) await expect(page.locator(`a[href="/shop/${handle}"]`)).toHaveCount(0);
  await expect(page.locator('#shop')).not.toContainText(/Pumpkin|Jack-o|Alam/);
  for (const handle of ENDED) {
    for (const path of [`/shop/${handle}`, `/products/${handle}`]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBeGreaterThanOrEqual(300);
      expect(response.status(), path).toBeLessThan(400);
      expect(response.headers().location, path).toMatch(/\/shop$/);
    }
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const handle of ENDED) expect(sitemap).not.toContain(handle);
});

test('the home page has no Halloween or Flag Day band, and Flag Day goes to the sale page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.sea-hw')).toHaveCount(0);
  await expect(page.locator('.offer-bar')).not.toContainText(/Flag Day/);
  await expect(page.locator('.site-header .nav-flag')).toHaveCount(0);
  await page.goto('/flag-day');
  await expect(page).toHaveURL(/\/year-end-sale$/);
});

test('the marigold pieces stay on the shop', async ({ page }) => {
  await page.goto('/shop/marigold-haat-bouquet');
  await expect(page.locator('.purchase h1')).toContainText('Marigold Haat Bouquet');
});

test('Diwali is gone: its pages and the toran redirect to the shop, and it is not an occasion', async ({ page }) => {
  for (const path of ['/diwali', '/diwali/bikanervala', '/shop/marigold-toran']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/shop$/);
  }
  await page.goto('/');
  await expect(page.locator('.sea-dw')).toHaveCount(0);
  await expect(page.locator('#occasions')).not.toContainText(/Diwali/i);
});

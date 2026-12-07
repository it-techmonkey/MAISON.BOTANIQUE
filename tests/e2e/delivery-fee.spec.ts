// Area: delivery fees. Free in Dubai, flat AED 35 elsewhere in the UAE (owner, 7 Dec 2026; replaced AED 35 / AED 65).
import { test, expect, openProduct, addToBag, openBag } from './fixtures';

test('the bag states free delivery in Dubai and the flat fee elsewhere, and offers no JVC option', async ({ page }) => {
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-cart-fee-note')).toContainText(/Free delivery in Dubai.*35 other emirates/);
  await expect(bag.locator('.ll-cart-jvc')).toHaveCount(0);
  await expect(bag).not.toContainText(/JVC|Jumeirah Village|AED 65|65 other/i);
});

test('the delivery page leads with free delivery in Dubai and states the flat AED 35 elsewhere', async ({ page }) => {
  await page.goto('/delivery');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: 'Free delivery in Dubai' })).toBeVisible();
  await expect(main).toContainText('Delivery is free in Dubai and AED 35 elsewhere');
  await expect(main).not.toContainText(/JVC|Jumeirah Village|AED 65/);
});

test('free delivery in Dubai is promised in the ribbon, the home page, the product page and the quick-add sheet', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.offer-bar')).toHaveAttribute('aria-label', /Free same-day delivery in Dubai/);
  await expect(page.locator('.hero-promises')).toContainText('Free same-day delivery in Dubai');
  await openProduct(page);
  await expect(page.locator('.purchase .free-delivery-note')).toContainText('Free delivery in Dubai · AED 35 to the other emirates');
  await page.goto('/shop');
  await page.locator('.mbc-add').first().click();
  await expect(page.locator('.ll-shop-panel--quickadd .free-delivery-note')).toContainText('Free delivery in Dubai');
});

test('free delivery is worded in Arabic too', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('maison-botanique-locale', 'ar'));
  await openProduct(page);
  await expect(page.locator('.purchase .free-delivery-note')).toContainText('توصيل مجاني في دبي');
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-cart-fee-note')).toContainText('توصيل مجاني في دبي');
});

// Area: delivery fees. Free in Dubai, AED 65 elsewhere in the UAE for orders from AED 250 (owner, 9 Dec 2026; it was AED 35).
import { test, expect, openProduct, addToBag, openBag } from './fixtures';

test('the bag states free delivery in Dubai and the flat fee elsewhere, and offers no JVC option', async ({ page }) => {
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-cart-fee-note')).toContainText(/Free delivery in Dubai.*65 other emirates/);
  // From AED 250 the bag has nothing to add (the default product costs more than the minimum).
  await expect(bag.locator('.ll-cart-min-note')).toHaveCount(0);
  await expect(bag.locator('.ll-cart-jvc')).toHaveCount(0);
  await expect(bag).not.toContainText(/JVC|Jumeirah Village|AED 35|35 other/i);
});

test('the delivery page leads with free delivery in Dubai and states the flat AED 65 elsewhere from AED 250', async ({ page }) => {
  await page.goto('/delivery');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: 'Free delivery in Dubai' })).toBeVisible();
  await expect(main).toContainText('Delivery is free in Dubai and AED 65 elsewhere');
  await expect(main).toContainText('AED 250');
  await expect(main).not.toContainText(/JVC|Jumeirah Village|AED 35/);
});

test('free delivery in Dubai is promised in the ribbon, the home page, the product page and the quick-add sheet', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.offer-bar')).toHaveAttribute('aria-label', /Free same-day delivery in Dubai/);
  await expect(page.locator('.hero-promises')).toContainText('Free same-day delivery in Dubai');
  await openProduct(page);
  await expect(page.locator('.purchase .free-delivery-note')).toContainText('Free delivery in Dubai · AED 65 to the other emirates (orders from AED 250)');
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

test('under AED 250 the bag says what is missing for delivery outside Dubai (minimum counts after discounts)', async ({ page }) => {
  await openProduct(page, 'paloma-mixed-rose-and-gypsophila-bouquet'); // Signature AED 219
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-cart-min-note')).toContainText(/Outside Dubai: add \d+ more \(minimum 250\)/);
});

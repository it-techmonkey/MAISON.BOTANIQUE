// Area: the Ferrero Rocher welcome gift. A bag add-on that is free with the welcome code (a Shopify "Buy X, get Y" code) and AED 25
// otherwise. It stays off the shop. Nothing is ever submitted and no real code is applied: the preview has no Shopify.
import { test, expect, openProduct, addToBag, openBag } from './fixtures';

const GIFT = 'ferrero-rocher-moments';

test('the bag offers the Ferrero as an add-on for AED 25, and adding it makes it a bag line with no gift note', async ({ page }) => {
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  const card = bag.locator('.bag-gift');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Add to your order');
  await expect(card).toContainText('Ferrero Rocher Moments');
  await expect(card).toContainText('16 pieces');
  await expect(card.locator('.bag-gift__price')).toContainText('25');
  await expect(card.locator('.bag-gift__price s')).toHaveCount(0);

  await card.getByRole('button', { name: 'Add' }).click();
  const line = bag.locator('.ll-cart-line', { hasText: 'Ferrero Rocher Moments' });
  await expect(line).toBeVisible();
  await expect(card).toHaveCount(0); // offered once
  await expect(line.locator('.ll-note-cta, .ll-note')).toHaveCount(0); // no handwritten card for chocolates
  await expect(line.locator('a[href^="/shop/"]')).toHaveCount(0); // it has no product page
  await expect(line).toContainText('Gift box · 16 pieces');
  await expect(bag.locator('.ll-cart-line')).toHaveCount(2);
});

test('with the welcome code the Ferrero is shown as the welcome gift, Free with the AED 25 struck', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mb-launch-offer-v1', JSON.stringify({ code: 'MAISONGIFT', savedDetails: true, channel: 'email', dismissedAt: Date.now() })));
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  const card = bag.locator('.bag-gift');
  await expect(card).toHaveClass(/is-free/);
  await expect(card).toContainText('Your welcome gift');
  await expect(card.locator('.bag-gift__price strong')).toHaveText('Free');
  await expect(card.locator('.bag-gift__price s')).toContainText('25');
  await expect(bag.locator('.bag-welcome')).toContainText('add the Ferrero Rocher below');
});

test('the old AED 10 code is dropped from the browser, and the offer is not advertised as AED 10', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mb-launch-offer-v1', JSON.stringify({ code: 'MAISON10', savedDetails: true, dismissedAt: Date.now() })));
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  // MAISON10 no longer counts: the bag offers the sign-up for the gift, not a welcome code.
  await expect(bag.locator('.bag-welcome')).toContainText('Get a free Ferrero Rocher with your first order');
  await expect(page.locator('body')).not.toContainText('AED 10');
});

test('the Ferrero is not in the shop, search, product pages or sitemap', async ({ page, request }) => {
  const missing = await page.goto(`/shop/${GIFT}`);
  expect(missing?.status()).toBe(404);
  await page.goto('/shop');
  await expect(page.locator('.mbc-piece').first()).toBeVisible();
  await expect(page.locator(`a[href="/shop/${GIFT}"]`)).toHaveCount(0);
  await expect(page.locator('#shop')).not.toContainText('Ferrero Rocher Moments');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).not.toContain(GIFT);
});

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
  await expect(line.locator('h3 a')).toHaveAttribute('href', `/shop/${GIFT}`); // the name opens its details page
  await expect(line).toContainText('Gift box · 16 pieces');
  await expect(bag.locator('.ll-cart-line')).toHaveCount(2);
});

const WITH_CODE = () => localStorage.setItem('mb-launch-offer-v1', JSON.stringify({ code: 'MAISONGIFT', savedDetails: true, channel: 'email', dismissedAt: Date.now() }));

test('with the welcome code and the box ticked, the Ferrero is added to the bag for the shopper', async ({ page }) => {
  await page.addInitScript(WITH_CODE);
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-cart-line', { hasText: 'Ferrero Rocher Moments' })).toBeVisible();
  await expect(bag.locator('.ll-cart-line')).toHaveCount(2);
  await expect(bag.locator('.bag-welcome input[type="checkbox"]')).toBeChecked();
  await expect(bag.locator('.bag-gift')).toHaveCount(0); // already in the bag, so not offered again
});

test('raising the free Ferrero quantity does not leave the bag stuck, and minus down to zero unticks the box', async ({ page }) => {
  await page.addInitScript(WITH_CODE);
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  const line = bag.locator('.ll-cart-line', { hasText: 'Ferrero Rocher Moments' });
  const qty = line.locator('.ll-quantity span');
  await expect(line).toBeVisible();
  await line.getByRole('button', { name: /\+/ }).click();
  await expect(qty).toHaveText('2');
  await expect(line.getByRole('button', { name: /\+/ })).toBeEnabled(); // not stuck in "Updating your bag"
  await expect(bag.locator('.bag-welcome input[type="checkbox"]')).toBeChecked();
  await line.getByRole('button', { name: /−/ }).click();
  await expect(qty).toHaveText('1');
  await line.getByRole('button', { name: /−/ }).click();
  await expect(line).toHaveCount(0);
  await expect(bag.locator('.bag-welcome input[type="checkbox"]')).not.toBeChecked();
});

test('taking the free Ferrero out unticks the box, and it is not put back; ticking again adds it', async ({ page }) => {
  await page.addInitScript(WITH_CODE);
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  const line = bag.locator('.ll-cart-line', { hasText: 'Ferrero Rocher Moments' });
  const box = bag.locator('.bag-welcome input[type="checkbox"]');
  await expect(line).toBeVisible();
  await line.locator('.ll-remove').click();
  await expect(line).toHaveCount(0);
  await expect(box).not.toBeChecked();
  await expect(bag.locator('.bag-gift')).toBeVisible(); // offered again at AED 25, not forced
  await page.waitForTimeout(800);
  await expect(line).toHaveCount(0); // nothing puts it back
  await box.check();
  await expect(line).toBeVisible();
});

test('removing the flower takes the Ferrero out with it, and it returns with the next flower while the box is ticked', async ({ page }) => {
  await page.addInitScript(WITH_CODE);
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-cart-line')).toHaveCount(2);
  await bag.locator('.ll-cart-line', { hasNotText: 'Ferrero Rocher Moments' }).locator('.ll-remove').click();
  await expect(bag.locator('.ll-cart-line')).toHaveCount(0); // never a bag with only the box
  await expect(bag.locator('.bag-welcome input[type="checkbox"]')).toBeChecked();
  await page.keyboard.press('Escape');
  await addToBag(page);
  const again = await openBag(page);
  await expect(again.locator('.ll-cart-line', { hasText: 'Ferrero Rocher Moments' })).toBeVisible();
});

test('without the welcome code, a paid Ferrero leaves the bag when the last flower does (it can not be ordered alone)', async ({ page }) => {
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await bag.locator('.bag-gift').getByRole('button', { name: 'Add' }).click();
  await expect(bag.locator('.ll-cart-line')).toHaveCount(2);
  await bag.locator('.ll-cart-line', { hasNotText: 'Ferrero Rocher Moments' }).locator('.ll-remove').click();
  await expect(bag.locator('.ll-cart-line')).toHaveCount(0);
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

test('the Ferrero has its own details page, linked from the bag, with an Add to bag button', async ({ page }) => {
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  const link = bag.locator('.bag-gift h3 a');
  await expect(link).toHaveAttribute('href', `/shop/${GIFT}`);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/shop/${GIFT}$`));
  await expect(page.locator('h1')).toHaveText('Ferrero Rocher Moments');
  // One photograph that fits the screen, with a small picture of each to switch between.
  await expect(page.locator('.addon-gallery__thumb')).toHaveCount(2);
  const main = page.locator('.addon-gallery__main img');
  const first = await main.getAttribute('src');
  // Retried: a click that lands before the page has finished loading does nothing.
  await expect(async () => {
    await page.locator('.addon-gallery__thumb').nth(1).click();
    await expect(main).not.toHaveAttribute('src', first!, { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await expect(page.locator('.purchase__price')).toContainText('25');
  await expect(page.locator('.details summary')).toContainText(['About the box', 'Ingredients and allergens', 'Delivery and storage', 'The welcome gift']);
  await expect(page.locator('.details')).toContainText('Contains hazelnuts, milk and wheat');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  // The page's own button adds the box; the bag then lists it once.
  await expect(page.locator('.site-header .header-action', { hasText: /Bag/ })).toContainText('(1)'); // the saved bag has loaded
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.locator('.addon-page__in-bag')).toHaveText('In your bag');
  await page.locator('.site-header .header-action', { hasText: /Bag/ }).click();
  await expect(page.locator('.ll-shop-panel--cart .ll-cart-line', { hasText: 'Ferrero Rocher Moments' })).toHaveCount(1);
});

test('the Ferrero is not in the shop, search or sitemap', async ({ page, request }) => {
  await page.goto('/shop');
  await expect(page.locator('.mbc-piece').first()).toBeVisible();
  await expect(page.locator(`a[href="/shop/${GIFT}"]`)).toHaveCount(0);
  await expect(page.locator('#shop')).not.toContainText('Ferrero Rocher Moments');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).not.toContain(GIFT);
});

test.describe('sign-up pop-up', () => {
  test.use({ showOffer: true });
  test('shows the Ferrero', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+04:00')); // outside the Year End Sale
    await page.goto('/');
    const offer = page.getByRole('dialog', { name: 'A free Ferrero Rocher with your first order' });
    await expect(offer).toBeVisible({ timeout: 10_000 });
    await expect(offer.locator('.lo-photo img')).toHaveAttribute('src', /ferrero-rocher-moments/);
  });
});

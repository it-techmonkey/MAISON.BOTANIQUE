// Area: phone layout at 390px. No sideways scrolling on the main shopping pages and sheets.
import { test, expect, openProduct, useEarliestDelivery, addToBag, openBag, expectNoHorizontalScroll } from './fixtures';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('home, shop and info pages fit a 390px phone', async ({ page }) => {
  for (const path of ['/', '/shop', '/delivery', '/faq']) {
    await page.goto(path);
    await expect(page.locator('#site-footer')).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalScroll(page, path);
  }
});

test('product page, quick-add sheet and bag fit a 390px phone', async ({ page }) => {
  await openProduct(page);
  await expectNoHorizontalScroll(page, 'product page');
  await addToBag(page);
  const bag = await openBag(page);
  const box = await bag.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390.5); // sub-pixel rounding while the sheet slides in
  await expectNoHorizontalScroll(page, 'bag open');

  await page.keyboard.press('Escape');
  await page.goto('/shop');
  await page.locator('.mbc-piece .mbc-add').first().click();
  const sheet = page.locator('.ll-shop-panel--quickadd');
  await expect(sheet).toBeVisible();
  expect((await sheet.boundingBox())!.width).toBeLessThanOrEqual(390.5); // sub-pixel rounding while the sheet slides in
  await expectNoHorizontalScroll(page, 'quick-add sheet');
});

test('the shop starts under the header and shows its first pieces on the first screen', async ({ page }) => {
  // An iPhone screen inside Instagram's browser, where most ad visitors arrive (6 Dec 2026).
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/shop');
  await expect(page.locator('.mbc-frame').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const header = (await page.locator('.site-header').boundingBox())!;
  const collection = (await page.locator('.mbc').boundingBox())!;
  expect(Math.abs(collection.y - (header.y + header.height)), 'no band between the header and the collection').toBeLessThanOrEqual(1);
  const image = (await page.locator('.mbc-frame').first().boundingBox())!;
  expect(image.y + image.height, 'first piece fully on the first screen').toBeLessThanOrEqual(664);
});

test('the bag keeps its footer short, leaving room for the pieces and delivery picker', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.ll-shop-primary')).toContainText('Choose delivery time');
  const footer = (await bag.locator('.ll-cart-footer').boundingBox())!;
  expect(footer.height, 'bag footer height at 390 × 664').toBeLessThanOrEqual(200);
});

test('with a delivery time chosen the bag footer stays compact and the checkout button is one line', async ({ page }) => {
  for (const [width, height] of [[360, 740], [390, 664]]) {
    await page.setViewportSize({ width, height });
    await openProduct(page);
    if (width === 360) { // the bag and its delivery time are remembered for the second size
      await useEarliestDelivery(page);
      await addToBag(page);
    }
    const bag = await openBag(page);
    await expect(bag.locator('.ll-shop-primary')).toContainText(/Continue to secure checkout|Preview checkout/); // a preview without Shopify says Preview checkout
    const footer = (await bag.locator('.ll-cart-footer').boundingBox())!;
    expect(footer.height, `${width}px: footer height`).toBeLessThanOrEqual(200);
    const button = (await bag.locator('.ll-cart-footer .ll-shop-primary').boundingBox())!;
    expect(button.height, `${width}px: checkout button is one line`).toBeLessThanOrEqual(50);
    const feeNote = (await bag.locator('.ll-cart-fee-note').boundingBox())!;
    expect(feeNote.height, `${width}px: the delivery-fee note is one line`).toBeLessThanOrEqual(18);
    await expect(bag.locator('.ll-cart-fee-note')).not.toContainText('added at checkout');
    const offer = bag.locator('.bag-welcome');
    if (await offer.count()) expect((await offer.boundingBox())!.height, `${width}px: the welcome-offer row is slim`).toBeLessThanOrEqual(52);
    await page.keyboard.press('Escape');
  }
});

test('a bag line fits the narrowest phones: gift note button, quantity, line total and Remove on one row', async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await openProduct(page);
    if (width === 320) await addToBag(page);
    const bag = await openBag(page);
    const line = bag.locator('.ll-cart-line').first();
    await expect(line.locator('.ll-note-cta')).toBeVisible();
    const row = await line.locator('.ll-cart-controls').boundingBox();
    for (const part of ['.ll-quantity', '.ll-cart-line-total', '.ll-remove']) {
      const box = (await line.locator(`.ll-cart-controls ${part}`).boundingBox())!;
      expect(box.y, `${width}px: ${part} shares the row`).toBeGreaterThanOrEqual(row!.y - 1);
      expect(box.y + box.height, `${width}px: ${part} stays in the row`).toBeLessThanOrEqual(row!.y + row!.height + 1);
      expect(box.x + box.width, `${width}px: ${part} stays on screen`).toBeLessThanOrEqual(width);
    }
    const sideways = await bag.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(sideways, `${width}px: the bag does not scroll sideways`).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
  }
});

test('Add buttons line up in each row of the shop grid', async ({ page }) => {
  await page.goto('/shop');
  const adds = page.locator('.mbc-piece .mbc-add');
  await expect(adds.first()).toBeVisible();
  const boxes = await adds.evaluateAll((nodes) => nodes.slice(0, 8).map((n) => n.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y })));
  // Two columns: buttons that share a row share a top edge (within 2px).
  for (let i = 0; i + 1 < boxes.length; i += 2) expect(Math.abs(boxes[i].y - boxes[i + 1].y)).toBeLessThanOrEqual(2);
});

test('the Bag button stays on screen at every desktop width, with and without the event link', async ({ page }) => {
  test.setTimeout(120_000);
  for (const date of ['2026-12-02T10:00:00+04:00', '2027-01-02T10:00:00+04:00']) {
    await page.clock.setFixedTime(new Date(date));
    for (const lang of ['en', 'ar']) {
      await page.setViewportSize({ width: 1440, height: 800 });
      await page.goto(`/shop?lang=${lang}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('.site-header .nav-sale')).toHaveCount(date.includes('-12-02') ? 1 : 0);
      for (const width of [1051, 1101, 1200, 1280, 1340, 1366, 1440, 1536, 1600, 1680, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        const box = await page.locator('.site-header .header-action').last().boundingBox();
        expect(box, `${lang} ${width}px`).not.toBeNull();
        expect(box!.x, `${lang} ${width}px ${date}: Bag left edge`).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width, `${lang} ${width}px ${date}: Bag right edge`).toBeLessThanOrEqual(width);
      }
    }
  }
});

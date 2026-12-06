// Area: WhatsApp links. The wa.me message must name the product, size, price and product link.
import { test, expect, PRODUCT, openProduct, useEarliestDelivery, addToBag, openBag, whatsappText, notConnected } from './fixtures';

test('product enquiry link carries name, size, price, delivery and product link @live', async ({ page }) => {
  await openProduct(page);
  const ask = page.locator('.qa-delivery .pd-ask');
  await expect(ask).toBeVisible();
  const name = (await page.locator('.purchase h1').innerText()).trim();
  await page.locator('.qa-size', { hasText: 'Grand' }).click();
  const price = (await page.locator('.qa-size', { hasText: 'Grand' }).locator('.qa-size-price > .money .money__n').innerText()).trim();
  await useEarliestDelivery(page);

  const text = whatsappText((await ask.getAttribute('href'))!);
  expect(text).toContain(`"${name}"`);
  expect(text).toContain('(Grand, AED ');
  expect(text).toContain(`AED ${price})`);
  expect(text).toMatch(/\nDelivery: .+ · \d+(am|pm) – \d+(am|pm)\n/);
  expect(text).toMatch(new RegExp(`https://[^\\s]+/shop/${PRODUCT}$`));
  await expect(ask).toHaveAttribute('data-wa-intent', 'product');
});

test('product page "Order on WhatsApp" sends this piece as chosen: size, card message, signature and delivery', async ({ page }) => {
  await openProduct(page);
  const order = page.locator('.qa-wa-order a');
  if (!(await order.count())) return notConnected('WhatsApp number');
  const name = (await page.locator('.purchase h1').innerText()).trim();
  await page.locator('.qa-size', { hasText: 'Grand' }).click();
  const price = (await page.locator('.qa-size', { hasText: 'Grand' }).locator('.qa-size-price > .money .money__n').innerText()).trim();
  await page.locator(`#gift-note-${PRODUCT}`).fill('Happy birthday, Mum');
  await page.getByPlaceholder('Signed').fill('Sam');
  await useEarliestDelivery(page);
  await expect(order).toHaveAttribute('data-wa-intent', 'order');
  await expect(order).toHaveAttribute('target', '_blank');
  const text = whatsappText((await order.getAttribute('href'))!);
  expect(text).toContain("I'd like to order:");
  expect(text).toContain(`• 1 × ${name} (Grand, AED ${price}) · “Happy birthday, Mum” · Signed: Sam`);
  expect(text).toMatch(/\n\nDelivery: .+ · \d+(am|pm) – \d+(am|pm)\n/);
  expect(text).toMatch(new RegExp(`https://[^\\s]+/shop/${PRODUCT}$`));
  // Ordering this way does not put anything in the bag.
  await expect(page.locator('.site-header .header-action', { hasText: /Bag/ })).toContainText('(0)');
});

test('product page "Order on WhatsApp" is in Arabic in Arabic', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('maison-botanique-locale', 'ar'));
  await openProduct(page);
  const order = page.locator('.qa-wa-order a');
  if (!(await order.count())) return notConnected('WhatsApp number');
  await expect(order).toContainText('اطلب عبر واتساب');
  expect(whatsappText((await order.getAttribute('href'))!)).toMatch(/^مرحباً ميزون بوتانيك، أود طلب:\n• 1 × /);
});

test('the quick-add sheet has the same "Order on WhatsApp" button for the chosen size', async ({ page }) => {
  await page.goto('/shop');
  await page.locator('.mbc-add').first().click();
  const sheet = page.locator('.ll-shop-panel--quickadd');
  await expect(sheet).toBeVisible();
  const order = sheet.locator('.qa-wa-order a');
  if (!(await order.count())) return notConnected('WhatsApp number');
  await expect(order).toHaveAttribute('data-wa-intent', 'order');
  const name = (await sheet.locator('.qa-hero h2').innerText()).trim();
  await sheet.locator('.qa-size', { hasText: 'Grand' }).click();
  const text = whatsappText((await order.getAttribute('href'))!);
  expect(text).toContain("I'd like to order:");
  expect(text).toContain(`• 1 × ${name} (Grand, AED `);
  expect(text).toMatch(/https:\/\/\S+\/shop\/[a-z0-9-]+$/);
});

test('bag "Order on WhatsApp" link lists the line and the delivery', async ({ page }) => {
  await openProduct(page);
  await expect(page.locator('.qa-delivery .pd-ask')).toBeVisible();
  const name = (await page.locator('.purchase h1').innerText()).trim();
  await useEarliestDelivery(page);
  await addToBag(page);
  const bag = await openBag(page);
  const text = whatsappText((await bag.locator('.ll-cart-wa').getAttribute('href'))!);
  expect(text).toContain("I'd like to order:");
  expect(text).toContain(`• 1 × ${name} (Signature)`);
  expect(text).toMatch(/Delivery: .+ · \d+(am|pm) – \d+(am|pm)$/);
  // Analytics tells orders from questions by this attribute (tests/whatsapp-tracking.test.mjs covers what is sent).
  await expect(bag.locator('.ll-cart-wa')).toHaveAttribute('data-wa-intent', 'order');
});

test('floating WhatsApp button opens a chat with the general greeting', async ({ page }) => {
  await page.goto('/delivery');
  const button = page.locator('.wa-float');
  await expect(button).toBeVisible();
  expect(whatsappText((await button.getAttribute('href'))!)).toBe('Hello Maison Botanique, I have a question about an order.');
  await expect(button).toHaveAttribute('target', '_blank');
  await expect(button).toHaveAttribute('data-wa-intent', 'general');
});

test('footer and contact page link to the same WhatsApp number', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.locator('.wa-float')).toBeVisible();
  const floatHref = await page.locator('.wa-float').getAttribute('href');
  const number = new URL(floatHref!).pathname;
  const footerLinks = page.locator('footer a[href^="https://wa.me/"]');
  await expect(footerLinks).toHaveCount(1);
  for (const link of await footerLinks.all()) expect(new URL((await link.getAttribute('href'))!).pathname).toBe(number);
  const contact = page.locator('.contact-details a[href^="https://wa.me/"]');
  await expect(contact).toBeVisible();
  expect(new URL((await contact.getAttribute('href'))!).pathname).toBe(number);
});

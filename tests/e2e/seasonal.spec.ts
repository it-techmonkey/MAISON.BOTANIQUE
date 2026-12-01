// Seasonal buying-flow regression: no delivery before a pre-order or after its season closes.
import { test, expect, openProduct, useEarliestDelivery, addToBag, openBag } from './fixtures';

const atDubaiNoon = (date: string) => new Date(`${date}T08:00:00Z`);
async function openClosedSeasonal(page: import('@playwright/test').Page, handle: string) {
  const response = await page.goto(`/shop/${handle}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator('.purchase h1')).toBeVisible();
}

test('the pumpkin delivery picker runs to Sunday 1 November', async ({ page }) => {
  await page.clock.install({ time: atDubaiNoon('2026-10-30') });
  await openProduct(page, 'pumpkin-and-pralines');
  await expect(page.locator('.dl-picker-product')).toContainText('Sun 1 Nov');
});

test('Halloween closes after 1 November', async ({ page }) => {
  await page.clock.install({ time: atDubaiNoon('2026-11-02') });
  await page.goto('/');
  await expect(page.locator('.sea-hw')).toHaveCount(0);
  await openClosedSeasonal(page, 'pumpkin-and-pralines');
  await expect(page.locator('.dl-picker-product [role="alert"]')).toContainText('has ended');
  await expect(page.locator('.qa-add')).toBeDisabled();
});

test('ordering closes when the last delivery window can no longer be booked', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-01T16:01:00Z') });
  await openClosedSeasonal(page, 'pumpkin-and-pralines');
  await expect(page.locator('.dl-picker-product [role="alert"]')).toContainText('has ended');
  await expect(page.locator('.qa-add')).toBeDisabled();
});

test('a saved early date cannot be sent through the seasonal WhatsApp order link', async ({ page }) => {
  await page.clock.install({ time: atDubaiNoon('2026-10-25') });
  await openProduct(page);
  await useEarliestDelivery(page);
  await addToBag(page);
  await openProduct(page, 'alam-round-uae-flag-roses');
  await addToBag(page);
  const bag = await openBag(page);
  await expect(bag.locator('.dl-picker .ll-cart-date-alert')).toContainText('choose another');
  await expect(bag.locator('.ll-cart-totals')).not.toContainText('Arrives');
  await expect(bag.getByRole('link', { name: 'Order on WhatsApp instead' })).toHaveCount(0);
  await bag.locator('.dl-picker .qa-day').first().click();
  // The time saved with the early date is kept for the new day, so a window is usually already chosen.
  const timeWindow = bag.locator('.dl-picker .dl-window input:enabled').first();
  await expect(async () => {
    if (!(await timeWindow.isChecked())) await timeWindow.check({ timeout: 2_000 });
    expect(await timeWindow.isChecked()).toBe(true);
  }).toPass();
  await expect(bag).toContainText(/Arrives\s*\w{3} \d{1,2} \w{3}/);
  const whatsapp = bag.getByRole('link', { name: 'Order on WhatsApp instead' });
  // Local builds may omit WhatsApp; a connected site must restore the link with the valid date.
  if (await page.locator('a[href^="https://wa.me/"]').count()) {
    await expect(whatsapp).toBeVisible();
    await expect(whatsapp).toHaveAttribute('href', /Delivery%3A/);
  }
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

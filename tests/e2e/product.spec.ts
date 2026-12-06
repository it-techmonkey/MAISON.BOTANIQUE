// Area: product page, sizes and add to bag.
import { test, expect, PRODUCT, openProduct, addToBag, openBag } from './fixtures';

test('product page shows name, price, struck price, off tag and the three sizes', async ({ page }) => {
  await openProduct(page);
  await expect(page.locator('.purchase__price strong')).toContainText(/\d/);
  await expect(page.locator('.purchase__price s')).toBeVisible();
  await expect(page.locator('.purchase__price .sale-tag')).toHaveText(/^\d+% off$/);
  await expect(page.locator('.qa-size-name strong')).toHaveText(['Signature', 'Grand', 'Luxe']);
});

test('choosing a size updates the add-to-bag price', async ({ page }) => {
  await openProduct(page);
  const price = (size: string) => page.locator('.qa-size', { hasText: size }).locator('.qa-size-price > .money .money__n').innerText();
  const signature = await price('Signature');
  const grand = await price('Grand');
  expect(Number(grand.replace(/\D/g, ''))).toBeGreaterThan(Number(signature.replace(/\D/g, '')));
  await expect(page.locator('.qa-add')).toContainText(signature);
  await page.locator('.qa-size', { hasText: 'Grand' }).click();
  await expect(page.locator('.qa-size', { hasText: 'Grand' })).toHaveClass(/is-selected/);
  await expect(page.locator('.qa-add')).toContainText(grand);
});

test('add to bag puts the chosen size and gift note in the bag @live', async ({ page }) => {
  await openProduct(page);
  const name = (await page.locator('.purchase h1').innerText()).trim();
  await page.locator('.qa-size', { hasText: 'Grand' }).click();
  await page.locator(`#gift-note-${PRODUCT}`).fill('Happy birthday');
  await addToBag(page);
  await expect(page.locator('.bag-toast')).toContainText('is in your bag');
  const bag = await openBag(page);
  const line = bag.locator('.ll-cart-line');
  await expect(line).toHaveCount(1);
  await expect(line.locator('h3')).toHaveText(name);
  await expect(line).toContainText('Grand');
  // A note written on the product page reads back as the card text, and Edit opens the same box and signature.
  const saved = line.locator('.ll-note.is-saved');
  await expect(saved.locator('blockquote')).toHaveText('Happy birthday');
  await saved.getByRole('button', { name: 'Edit' }).click();
  await line.locator('.ll-note textarea').fill('Happy birthday, Mum');
  await line.getByPlaceholder('Signed').fill('Sam');
  await line.getByRole('button', { name: 'Save note' }).click();
  await expect(saved.locator('blockquote')).toHaveText('Happy birthday, Mum');
  await expect(saved).toContainText('Signed: Sam');

  // The change survives a reload. Where the cart is Shopify's, the save is a network call that lands a moment
  // later, so reload until it has.
  await expect(async () => {
    await page.reload();
    const again = await openBag(page);
    await expect(again.locator('.ll-cart-line .ll-note.is-saved blockquote')).toHaveText('Happy birthday, Mum', { timeout: 3000 });
    await expect(again.locator('.ll-cart-line .ll-note.is-saved')).toContainText('Signed: Sam', { timeout: 3000 });
  }).toPass({ timeout: 25_000 });
});

test('a bag line without a note offers a proper gift note, with card, signature and a secret option', async ({ page }) => {
  await openProduct(page);
  await addToBag(page);
  const bag = await openBag(page);
  // The "added to your bag" message gives way to the bag instead of covering its checkout button.
  await expect(page.locator('.bag-toast')).not.toHaveClass(/is-on/);
  const line = bag.locator('.ll-cart-line');
  const cta = line.getByRole('button', { name: /Add a gift note/ });
  await expect(cta).toContainText('Handwritten on a card in our studio');
  await cta.click();
  await expect(line.getByRole('button', { name: 'Save note' })).toBeDisabled(); // nothing to save yet
  await line.locator('.ll-note textarea').fill('Thinking of you');
  await line.getByRole('switch', { name: 'Keep it a secret' }).click();
  await expect(line.getByPlaceholder('Signed')).toBeDisabled();
  await line.getByRole('button', { name: 'Save note' }).click();
  await expect(line.locator('.ll-note.is-saved blockquote')).toHaveText('Thinking of you');
  await expect(line.locator('.ll-note.is-saved')).toContainText('Someone who adores you');
  await expect(line.locator('.ll-cart-controls .ll-cart-line-total')).toBeVisible();
  await line.getByRole('button', { name: 'Remove note' }).click();
  await expect(line.getByRole('button', { name: /Add a gift note/ })).toBeVisible();
});

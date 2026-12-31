const { test, expect } = require('../../support/test');

test.describe('US-113 Retry or cancel from the tracking page', () => {
  const failed = async (page, shop) => {
    await shop.exampleB();
    await shop.placeOrder({ card: '0002' });
    await expect(page.getByRole('dialog')).toContainText('PAYMENT_FAILED', { timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/p\/track\//);
    await expect(page.getByRole('main')).toContainText(/PAYMENT_FAILED\.\s*Card declined by issuer/);
  };

  test('retry', async ({ page, shop }) => {
    await failed(page, shop);
    await expect(page.locator('.stage.done, .stage.current')).toHaveCount(0);
    await page.getByRole('button', { name: /Retry payment/ }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toContainText('PAYMENT_FAILED');
    await sheet.getByRole('radio', { name: /4242/ }).click();
    await sheet.getByRole('button', { name: /^Retry payment/ }).click();
    await shop.confirmed();
  });

  test('cancel stays on the page', async ({ page, shop }) => {
    await failed(page, shop);
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
    await expect(page.getByRole('main')).toContainText('This order was rolled back.');
    await expect(page.getByRole('main')).not.toContainText(/Refund of/);
    await expect(page).toHaveURL(/\/p\/track\//);
  });
});

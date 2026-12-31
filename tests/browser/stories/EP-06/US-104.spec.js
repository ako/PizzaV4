const { test, expect, expectLikePrototype, phone, desktop } = require('../../support/test');

test.describe('US-104 Declined card or insufficient funds', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.prototypeCart({ extras: [] });
      await shop.placeOrder({ card: '0002' });
      await expect(page.getByRole('dialog')).toContainText('ERROR 402 // PAYMENT_FAILED', { timeout: 15_000 });
      await expectLikePrototype(page, 'payment-declined', width);
    });
  }

  for (const [card, reason] of [['0002', 'Card declined by issuer'], ['9995', 'Insufficient funds']]) {
    test(`${card}: ${reason}`, async ({ page, shop }) => {
      await shop.exampleB();
      await shop.placeOrder({ card });
      const sheet = page.getByRole('dialog');
      await expect(sheet).toContainText('ERROR 402 // PAYMENT_FAILED', { timeout: 15_000 });
      await expect(sheet.getByRole('alert')).toContainText(reason);
      await expect(sheet).toContainText('Attempt 1 of 3 failed');
      await expect(sheet).toContainText(`[PAYMENT] ERROR 402: ${reason}. Attempt 1 of 3.`);
      await expect(sheet.getByRole('button', { name: /^Retry payment/ })).toBeEnabled();
      await expect(sheet.getByRole('button', { name: 'Cancel order' })).toBeEnabled();
      await page.keyboard.press('Escape');
      await expect(page).toHaveURL(/\/p\/track\//);
      await shop.expectCount(2);
    });
  }
});

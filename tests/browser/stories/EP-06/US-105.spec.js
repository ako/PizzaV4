const { test, expect } = require('../../support/test');
const { speed } = require('../../support/server');

test.describe('US-105 Gateway timeout', () => {
  test('the gateway does not answer in time', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.placeOrder({ card: '0005' });
    const start = Date.now(), sheet = page.getByRole('dialog');
    await expect(sheet).toContainText('ERROR 402 // PAYMENT_FAILED', { timeout: 20_000 });
    if (speed === 1) expect(Date.now() - start).toBeGreaterThan(8000);
    await expect(sheet.getByRole('alert')).toContainText('Payment gateway timed out');
    await expect(sheet).toContainText('Attempt 1 of 3 failed');
  });
});

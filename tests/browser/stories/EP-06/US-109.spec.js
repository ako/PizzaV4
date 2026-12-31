const { test, expect } = require('../../support/test');
const { query, speed } = require('../../support/server');

test.describe('US-109 Abandoned failed payment expires', () => {
  test.skip(speed !== 10, 'takes ten minutes at speed 1');
  test('after 60 seconds at speed 10', async ({ page, shop }) => {
    test.setTimeout(150_000);
    await shop.exampleB();
    await shop.placeOrder({ card: '0002' });
    const token = page.url().split('/').pop();
    await expect(page.getByRole('dialog')).toContainText('PAYMENT_FAILED', { timeout: 15_000 });
    const start = Date.now();
    await page.goto(`/p/track/${token}`);
    await shop.expectStatus(/PAYMENT_FAILED/);
    await expect(page.getByRole('main')).toContainText('Payment was not completed.', { timeout: 90_000 });
    expect(Date.now() - start).toBeGreaterThan(45_000);
    await expect(page.getByRole('main')).toContainText('[ROLLBACK] Payment window expired. Order rolled back.');
    const [order] = query(`SELECT o.CancelledBy AS actor, o.CancelReason AS reason FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(order).toEqual({ actor: 'SYSTEM', reason: 'Payment not completed in time' });
  });
});

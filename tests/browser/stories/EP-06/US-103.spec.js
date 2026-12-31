const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-103 Successful payment', () => {
  test('queues the order once and empties the cart', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.placeOrder();
    await shop.confirmed();
    const token = page.url().split('/').pop();
    const [order] = query(`SELECT o.OrderNumber AS n, o.PaymentStatus AS payment, o.PaidAt AS paid, o.QueuedAt AS queued, o.CouponCode AS coupon FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(order).toMatchObject({ payment: 'PAID', coupon: 'GITHUB_STUDENT' });
    expect(order.paid && order.queued).toBeTruthy();
    const attempts = query(`SELECT a.Status AS status, a.TransactionId AS txn FROM Orders.PaymentAttempt AS a INNER JOIN a/Orders.PaymentAttempt_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(attempts).toHaveLength(1);
    expect(attempts[0].status).toBe('SUCCEEDED');
    expect(attempts[0].txn).toMatch(/^txn_sim_[0-9a-f]{12}$/);
    await expect(page.getByRole('dialog')).toContainText(`[PAYMENT] Payment confirmed. TxID ${attempts[0].txn}`);
    await expect(page.getByRole('dialog')).toContainText(/\[KITCHEN\] Order queued at position \d+\./);
    await page.goto('/p/checkout');
    await expect(page).toHaveURL(/\/p\/menu/, { timeout: 15_000 });
    await shop.expectCount(0);
  });

  test('a coupon that did not apply is not stored', async ({ page, shop }) => {
    await shop.exampleB('FREE_DISPATCH');
    await shop.placeOrder({ pickup: true });
    await shop.confirmed();
    const token = page.url().split('/').pop();
    const [order] = query(`SELECT o.CouponCode AS coupon, o.Total AS total FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(order.coupon || '').toBe('');
    expect(Number(order.total)).toBe(23.34);
  });

  for (const method of ['Apple Pay', 'Google Pay', 'Mastercard •••• 4444']) {
    test(`${method} approves`, async ({ page, shop }) => {
      await shop.exampleB();
      await shop.openCheckout();
      await shop.fillCheckout();
      await page.getByRole('radio', { name: new RegExp(method) }).click();
      await shop.settled();
      await shop.executeOrder.click();
      await shop.confirmed();
      await expect(page.getByRole('dialog')).toContainText(method);
    });
  }
});

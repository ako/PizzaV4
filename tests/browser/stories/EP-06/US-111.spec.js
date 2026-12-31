const { test, expect } = require('../../support/test');
const { query, speed } = require('../../support/server');

test.describe('US-111 Simulated refund on cancellation', () => {
  test('returns the full total once', async ({ page, shop }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    const { token } = await shop.trackNewOrder();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: /Rollback|Cancel order/ }).last().click();
    await expect(page.getByRole('main')).toContainText('Refund of $26.58 issued to Visa •••• 4242 (simulated).');
    const attempts = query(`SELECT a.Status AS status, a.RefundId AS refund, a.RefundedAt AS moment, o.PaymentStatus AS payment FROM Orders.PaymentAttempt AS a INNER JOIN a/Orders.PaymentAttempt_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ status: 'REFUNDED', payment: 'REFUNDED' });
    expect(attempts[0].refund).toMatch(/^rfd_sim_[0-9a-f]{12}$/);
    await page.goto(`/p/order/${token}`);
    await expect(page.getByRole('main')).toContainText(attempts[0].refund);
  });
});

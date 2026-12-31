const { test, expect } = require('../../support/test');
const { query, speed } = require('../../support/server');

test.describe('US-285 Conflicting change by someone else', () => {
  test('retry in two tabs starts one payment', async ({ page, shop, context }) => {
    await shop.exampleB();
    await shop.placeOrder({ card: '0002' });
    await expect(page.getByRole('dialog')).toContainText('PAYMENT_FAILED', { timeout: 15_000 });
    const token = page.url().split('/').pop(), other = await context.newPage();
    await other.goto(page.url());
    const retry = (tab) => tab.getByRole('dialog').getByRole('button', { name: /^Retry payment/ });
    await retry(other).waitFor();
    await other.waitForTimeout(500);
    await Promise.all([retry(page).click(), retry(other).click()]);
    await expect.poll(async () => (await Promise.all([page, other].map((tab) => tab.locator('.toast').allInnerTexts()))).flat().join(' ')).toContain('A payment attempt is already processing.');
    expect(query(`SELECT a.AttemptNumber AS n FROM Orders.PaymentAttempt AS a INNER JOIN a/Orders.PaymentAttempt_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`)).toHaveLength(2);
  });

  test('a rollback in two tabs is one rollback and one refund', async ({ page, shop, context }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    const { token } = await shop.trackNewOrder();
    const other = await context.newPage();
    await other.goto(page.url());
    for (const tab of [page, other]) await tab.getByRole('button', { name: 'Cancel order' }).click();
    await Promise.all([page, other].map((tab) => tab.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click()));
    await expect.poll(async () => (await Promise.all([page, other].map((tab) => tab.locator('.toast').allInnerTexts()))).flat().join(' ')).toContain('This order is already ROLLED_BACK.');
    expect(query(`SELECT a.RefundId AS refund FROM Orders.PaymentAttempt AS a INNER JOIN a/Orders.PaymentAttempt_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`)).toHaveLength(1);
    expect(query(`SELECT c.ToStatus AS status FROM Orders.OrderStatusChange AS c INNER JOIN c/Orders.OrderStatusChange_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}' AND c.ToStatus = 'CANCELLED'`)).toHaveLength(1);
  });
});

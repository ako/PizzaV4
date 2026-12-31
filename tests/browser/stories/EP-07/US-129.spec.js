const { test, expect } = require('../../support/test');
const { query, speed } = require('../../support/server');

test.describe('US-129 Roll back (cancel) a queued order', () => {
  test('after a confirmation, with a refund', async ({ page, shop }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    const { number, token } = await shop.trackNewOrder();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    const question = page.getByRole('alertdialog');
    await expect(question).toContainText(number);
    await expect(question).toContainText('$26.58 will be refunded to Visa •••• 4242 (simulated).');
    await question.getByRole('button', { name: 'Cancel order' }).click();
    await shop.expectStatus('ROLLED_BACK');
    await expect(page.getByRole('log')).toContainText('[ROLLBACK] Order rolled back by customer. Refund issued.');
    const [order] = query(`SELECT o.Status AS status, o.CancelledBy AS actor, o.CancelReason AS reason FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(order).toEqual({ status: 'CANCELLED', actor: 'GUEST', reason: 'Cancelled by customer' });
  });

  test('too late when baking started while the question was open', async ({ page, shop }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    const { token } = await shop.trackNewOrder();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    const question = page.getByRole('alertdialog');
    await expect(question).toBeVisible();
    await expect.poll(() => query(`SELECT o.Status AS status FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`)[0].status, { timeout: 40_000 }).not.toBe('QUEUED');
    await question.getByRole('button', { name: 'Cancel order' }).click();
    await shop.expectToast(/ROLLBACK REJECTED — your order is already (in the oven|packed)\./);
    await expect(page.getByRole('main')).not.toContainText('This order was rolled back.');
  });

  test('keeping the order changes nothing', async ({ page, shop }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    await shop.trackNewOrder();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await shop.expectStatus(/QUEUED|BAKING/);
  });
});

const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-106 Retry payment with another method', () => {
  test('the same order is paid with Apple Pay', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.placeOrder({ card: '0002' });
    const token = page.url().split('/').pop(), sheet = page.getByRole('dialog');
    const read = () => query(`SELECT o.OrderNumber AS n, o.CommitHash AS hash, o.Total AS total FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`)[0];
    await expect(sheet).toContainText('PAYMENT_FAILED', { timeout: 15_000 });
    const before = read();
    await sheet.getByRole('radio', { name: /Apple Pay/ }).click();
    await sheet.getByRole('button', { name: /^Retry payment/ }).click();
    await shop.confirmed();
    expect(read()).toEqual(before);
    const steps = query(`SELECT c.FromStatus AS a, c.ToStatus AS b FROM Orders.OrderStatusChange AS c INNER JOIN c/Orders.OrderStatusChange_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}' ORDER BY c.ChangedAt`);
    expect(steps.map((step) => step.b).slice(0, 4)).toEqual(['PAYMENT_PENDING', 'PAYMENT_FAILED', 'PAYMENT_PENDING', 'QUEUED']);
    await page.goto(`/p/track/${token}`);
    await expect(page.locator('.trk')).toContainText('[PAYMENT] Retrying payment (attempt 2 of 3)…');
  });
});

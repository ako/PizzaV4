const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-108 Cancel the order before payment', () => {
  test('nothing is charged and the cart is back', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.placeOrder({ card: '0002' });
    const token = page.url().split('/').pop();
    await expect(page.getByRole('dialog')).toContainText('PAYMENT_FAILED', { timeout: 15_000 });
    await page.getByRole('button', { name: 'Cancel order' }).click();
    const question = page.getByRole('alertdialog');
    await expect(question).toContainText('Nothing has been charged.');
    await question.getByRole('button', { name: 'Keep order' }).click();
    await expect(question).toHaveCount(0);
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await question.getByRole('button', { name: 'Cancel order' }).click();
    await shop.expectToast(/Order MX-\d+ cancelled\. Nothing was charged\./);
    await expect(shop.cart.getByRole('listitem')).toHaveCount(2);
    const [order] = query(`SELECT o.CancelledBy AS actor, o.CancelReason AS reason, o.PaymentStatus AS payment FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(order).toEqual({ actor: 'GUEST', reason: 'Cancelled by customer before payment', payment: 'UNPAID' });
    await page.goto(`/p/track/${token}`);
    await expect(page.locator('.trk')).toContainText('[ROLLBACK] Order rolled back by customer before payment.');
  });
});

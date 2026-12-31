const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-089 Minimum delivery order', () => {
  test('blocks delivery, not pickup', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCheckout();
    await expect(page.getByRole('main')).toContainText('Delivery requires a subtotal of $15.00. Add $0.01 more or choose pickup.');
    await shop.fillCheckout();
    await shop.executeOrder.click();
    await shop.settled();
    await expect(page).toHaveURL(/\/p\/checkout/);
    await shop.choosePickup();
    await expect(page.locator('.co-right')).toContainText(/EXEC_TOTAL\s*\$16\.28/);
    await shop.executeOrder.click();
    await expect(page).toHaveURL(/\/p\/pay\//);
  });
});

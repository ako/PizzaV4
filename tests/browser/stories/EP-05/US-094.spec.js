const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-094 Coupon re-check for the order type', () => {
  test('FREE_DISPATCH is for delivery', async ({ page, shop }) => {
    await shop.exampleB('FREE_DISPATCH');
    await shop.openCheckout();
    const summary = page.locator('.co-right');
    await expect(summary).toContainText(/FREE_DISPATCH.*Free delivery on this order\./s);
    await expect(summary.getByRole('textbox')).toHaveCount(0);
    await shop.choosePickup();
    await expect(summary).toContainText('FREE_DISPATCH is valid for delivery orders only');
    await page.getByRole('radio', { name: /DELIVERY/ }).click();
    await expect(summary).toContainText('Free delivery on this order.');
    await expect(summary).toContainText(/Pipeline Transit Fee\s*\$0\.00/);
    await shop.choosePickup();
    await shop.fillCheckout({ address: null });
    await shop.executeOrder.click();
    await expect(page).toHaveURL(/\/p\/pay\//);
  });
});

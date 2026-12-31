const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-088 Delivery fee', () => {
  test('is free from $40.00 before discount', async ({ page, shop }) => {
    await shop.configure('binary-bbq', { size: 'Large' });
    await shop.addToCart();
    await shop.import('Inferno Payload');
    await shop.openCart();
    await shop.applyCoupon('GITHUB_STUDENT');
    await shop.openCheckout();
    const summary = page.locator('.co-right');
    await expect(summary).toContainText(/SUBTOTAL_PAYLOAD\s*\$42\.49/);
    await expect(summary).toContainText('−$6.37');
    await expect(summary).toContainText(/Pipeline Transit Fee\s*\$0\.00\s*FREE_DISPATCH/);
  });

  test('$3.99 below that, unless the coupon waives it', async ({ page, shop }) => {
    await shop.exampleB(null);
    await shop.openCheckout();
    await expect(page.locator('.co-right')).toContainText(/Pipeline Transit Fee\s*\$3\.99/);
    await shop.openCart();
    await shop.applyCoupon('FREE_DISPATCH');
    await page.keyboard.press('Escape');
    await expect(page.locator('.co-right')).toContainText(/Pipeline Transit Fee\s*\$0\.00\s*FREE_DISPATCH/);
  });
});

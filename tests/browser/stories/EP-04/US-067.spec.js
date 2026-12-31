const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-067 Coupon validation messages', () => {
  test('unknown, expired and not yet reached', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCart();
    for (const [code, message] of [['PIZZA50', 'Coupon not found: PIZZA50'], ['HOTFIX10', 'Coupon HOTFIX10 has expired']]) {
      await shop.applyCoupon(code);
      await expect(shop.cart.getByRole('alert')).toContainText(message);
      await expect(shop.cart.getByRole('button', { name: /^Remove coupon/ })).toHaveCount(0);
    }
    await shop.applyCoupon('GITHUB_STUDENT');
    await expect(shop.cart).toContainText('Add $5.01 more to use GITHUB_STUDENT');
    await expect(shop.cart).toContainText('NOT_APPLIED');
    await page.keyboard.press('Escape');
    await shop.placeOrder({ pickup: true });
    await shop.confirmed();
    await expect(page.getByRole('dialog')).toContainText('$16.28');
  });
});

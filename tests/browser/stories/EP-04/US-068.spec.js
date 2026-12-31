const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-068 Remove or replace the coupon', () => {
  test('one coupon at a time, and a wrong code never replaces a good one', async ({ shop }) => {
    await shop.exampleB();
    await shop.openCart();
    await shop.applyCoupon('FREE_DISPATCH');
    await expect(shop.cart).not.toContainText('−$3.22');
    await expect(shop.cart).toContainText('Free delivery on this order.');
    await shop.applyCoupon('PIZZA50');
    await expect(shop.cart).toContainText('Coupon not found: PIZZA50');
    await expect(shop.cart).toContainText('Free delivery on this order.');
    await shop.applyCoupon('GITHUB_STUDENT');
    await expect(shop.cart).toContainText('−$3.22');
    await shop.cart.getByRole('button', { name: 'Remove coupon GITHUB_STUDENT' }).click();
    await expect(shop.cart).not.toContainText('−$3.22');
    await expect(shop.cart).toContainText(/EXEC_TOTAL_OUTPUT.*\$21\.49/s);
  });
});

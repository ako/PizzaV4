const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-066 Apply a coupon', () => {
  test('a student gets 15 percent, typed in any case', async ({ shop }) => {
    await shop.exampleB('github_student');
    await shop.openCart();
    for (const text of ['GITHUB_STUDENT', 'Student discount: 15% off, up to $10.', '−$3.22']) await expect(shop.cart).toContainText(text);
  });

  test('at most ten dollars', async ({ shop }) => {
    await shop.configure('binary-bbq', { size: 'Large', quantity: 4 });
    await shop.addToCart();
    await shop.openCart();
    await expect(shop.cart).toContainText('$96.00');
    await shop.applyCoupon('GITHUB_STUDENT');
    await expect(shop.cart).toContainText('−$10.00');
    await expect(shop.cart).toContainText(/EXEC_TOTAL_OUTPUT.*\$86\.00/s);
  });

  test('free delivery', async ({ shop }) => {
    await shop.exampleB('FREE_DISPATCH');
    await shop.openCart();
    await expect(shop.cart).toContainText('Free delivery on this order.');
    await expect(shop.cart).toContainText(/EXEC_TOTAL_OUTPUT.*\$21\.49/s);
    await shop.openCheckout();
    await expect(shop.page.locator('.co-right')).toContainText(/Pipeline Transit Fee\s*\$0\.00/);
  });
});

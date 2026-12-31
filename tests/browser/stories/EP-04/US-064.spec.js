const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-064 Remove a line (rm)', () => {
  test('removes a line, and with the last one the coupon', async ({ shop }) => {
    await shop.exampleB();
    await shop.openCart();
    await shop.cart.getByRole('button', { name: 'Remove Garlic Knot Loop from cart' }).click();
    await expect(shop.cart).toContainText(/Dependencies Subtotal\s*\$14\.99/);
    await shop.expectToast('Removed Garlic Knot Loop from MANIFEST.LOCK.');
    await shop.cart.getByRole('button', { name: 'Remove The Root Pizza from cart' }).click();
    await expect(shop.cart).toContainText('MANIFEST.LOCK is empty');
    await shop.import('The Root Pizza', 2);
    await shop.openCart();
    await expect(shop.cart).not.toContainText('GITHUB_STUDENT');
  });
});

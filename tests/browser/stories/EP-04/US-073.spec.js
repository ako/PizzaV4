const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-073 Proceed to checkout', () => {
  test('from the cart, unless there are only drinks', async ({ page, shop }) => {
    await shop.import('Mate Compiler Tonic', 4);
    await shop.openCart();
    await expect(shop.cart).toContainText("Add at least one pizza, side or dessert. Drinks-only orders can't be deployed.");
    await expect(shop.cart.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('aria-disabled', 'true');
    await shop.import('The Root Pizza');
    await shop.openCart();
    await shop.cart.getByRole('link', { name: 'Go to checkout' }).click();
    await expect(page).toHaveURL(/\/p\/checkout/);
    await expect(page.locator('.co-right')).toContainText('The Root Pizza');
  });
});

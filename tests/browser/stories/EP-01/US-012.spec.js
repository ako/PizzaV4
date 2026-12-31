const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-012 Dev labels with plain meaning', () => {
  test('every dev label says what it means', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCart();
    await expect(shop.cart).toHaveAccessibleName('MANIFEST.LOCK — your cart');
    await expect(shop.cart.getByRole('button', { name: 'Empty the cart' })).toContainText('CLEAR (rm -rf)');
    await shop.open('/p/configure/root-pizza');
    for (const name of ['scale_factor // size', 'core_kernel // crust', 'base_layer // sauce', 'cheese_driver // cheese']) await expect(page.getByRole('heading', { name })).toBeVisible();
    await shop.openCheckout();
    await expect(shop.executeOrder).toHaveAccessibleName(/^Place order and pay/);
    await expect(page.getByLabel('ADDRESS_LINE_1').first()).toHaveAccessibleName(/street|address/i);
  });

  test('a status has a plain label next to it, and the rollback says it cancels', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.trackNewOrder({ pickup: true });
    await expect(page.locator('.trk-head')).toContainText(/Order received|In the oven|Quality check|Ready for pickup/);
    await expect(page.getByRole('button', { name: /^Cancel order/ })).toContainText('Rollback order');
  });
});

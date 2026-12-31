const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-062 Empty cart state', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open('/');
      await shop.openCart();
      await expectLikePrototype(page, 'cart-empty', width);
    });
  }

  test('shows a way to the menu and nothing to pay', async ({ page, shop }) => {
    await shop.open('/');
    await shop.openCart();
    await expect(shop.cart).toContainText('0 DEPENDENCIES INSTALLED');
    await expect(shop.cart).toContainText('MANIFEST.LOCK is empty');
    await expect(shop.cart.locator('img[src$="empty-cart.png"]')).toBeVisible();
    await expect(shop.cart).not.toContainText(/EXEC_TOTAL_OUTPUT|coupon|checkout\.yml/);
    await shop.cart.getByRole('link', { name: 'git checkout menu' }).click();
    await expect(page).toHaveURL(/\/p\/menu/);
  });
});

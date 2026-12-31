const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

const { whileSoldOut } = require('../../support/server');

test.describe('US-071 Unavailable lines in the cart', () => {
  test('a line that can no longer be made blocks the checkout until it is changed or removed', async ({ shop }) => {
    await shop.configure('clean-code', { size: 'Large' });
    await shop.addToCart();
    await shop.import('Cola Cache');
    await whileSoldOut('clean-code', async () => {
      await shop.openCart();
      const line = shop.line('The Clean Code');
      await expect(line).toContainText('404: OUT_OF_STOCK — no longer available today.');
      await expect(line.getByRole('link', { name: 'Edit The Clean Code' })).toBeVisible();
      await expect(shop.cart).toContainText('Remove unavailable items from your manifest first.');
      await expect(shop.cart.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('aria-disabled', 'true');
      await line.getByRole('button', { name: /^Remove/ }).click();
      await expect(shop.cart).not.toContainText('OUT_OF_STOCK');
    });
  });
});

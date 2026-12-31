const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-051 Unavailable options and ingredients', () => {
  test('what is out of stock is left out, the pizza can be ordered', async ({ page, shop }) => {
    await shop.open('/p/configure/inferno-payload', '.ctabar');
    const extra = page.getByRole('checkbox', { name: /^jalapenos/ });
    await expect(extra).toBeDisabled();
    await expect(extra).toHaveAccessibleName(/unavailable today/);
    const row = page.locator('.ing').filter({ hasText: 'Fresh jalapeños' });
    await expect(row).toHaveClass(/removed/);
    await expect(row).toContainText('unavailable today');
    await shop.addToCart();
    await shop.expectCount(1);
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-032 Terminal Debugger cart panel (desktop menu)', () => {
  test('follows the cart', async ({ page, shop }) => {
    await shop.open('/p/menu', 'article');
    const panel = page.getByRole('complementary', { name: /Terminal Debugger/ });
    expect(Math.round((await panel.boundingBox()).width)).toBe(320);
    await expect(panel).toContainText('session: active_order');
    await expect(panel).toContainText('// Memory address empty');
    await expect(panel.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('aria-disabled', 'true');
    await shop.card('The Root Pizza').getByRole('button', { name: /^Add/ }).click();
    await expect(panel).toContainText('[OK] 1× The Root Pizza (Medium 12") $14.99');
    await expect(panel).toContainText(/Total Output:\s*\$14.99/);
    await panel.getByRole('button', { name: 'Open cart' }).click();
    await expect(shop.cart).toBeVisible();
    await page.keyboard.press('Escape');
    await panel.getByRole('link', { name: 'Go to checkout' }).click();
    await expect(page).toHaveURL(/\/p\/checkout/);
  });

  test('is a desktop panel only', async ({ page, shop }) => {
    await page.setViewportSize({ width: 1199, height: 900 });
    await shop.open('/p/menu', 'article');
    await expect(page.getByRole('complementary', { name: /Terminal Debugger/ })).toBeHidden();
  });
});

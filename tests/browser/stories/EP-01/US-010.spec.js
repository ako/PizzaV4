const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-010 Toast notifications', () => {
  test('names the added item, offers the cart and disappears after 4 seconds', async ({ page, shop }) => {
    await shop.import('Inferno Payload');
    const toast = shop.toasts.first();
    await expect(toast).toContainText('Inferno Payload');
    await expect(page.locator('.toasts')).toHaveAttribute('aria-live', 'polite');
    const box = await page.locator('.toasts').boundingBox();
    expect(box.x + box.width).toBeGreaterThan(1380);
    await toast.getByText('View manifest').click();
    await expect(shop.cart).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shop.toasts).toHaveCount(0, { timeout: 6000 });
  });

  test('shows at most three, and closes with the keyboard', async ({ page, shop }) => {
    await shop.open('/p/menu/drinks.env', 'article');
    await page.evaluate(() => { for (const text of ['one', 'two', 'three', 'four']) window.gitPizza.toast(text, 'error'); });
    await expect(shop.toasts).toHaveCount(3);
    await expect(shop.toasts.filter({ hasText: 'one' })).toHaveCount(0);
    await shop.toasts.first().getByRole('button', { name: 'Close notification' }).press('Enter');
    await expect(shop.toasts).toHaveCount(2);
    await page.waitForTimeout(6500);
    await expect(shop.toasts, 'an error stays until it is closed').toHaveCount(2);
  });
});

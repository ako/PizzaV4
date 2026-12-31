const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-034 Menu loading state', () => {
  test('shows skeleton cards while the menu loads', async ({ page, shop }) => {
    await shop.open('/');
    await page.route('**/xas/**', async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue(); });
    await page.getByRole('link', { name: 'Open the menu' }).click();
    await expect(page.locator('.menu-loading')).toBeVisible();
    await expect(page.locator('main article').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('.menu-loading')).toBeHidden();
    await page.unroute('**/xas/**');
  });
});

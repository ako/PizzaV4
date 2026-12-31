const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-003 Phone bottom tab bar', () => {
  test.use({ viewport: phone });

  test('has three tabs that open menu, cart and tracking', async ({ page, shop }) => {
    await shop.open('/p/menu');
    const bar = page.locator('.bottom-nav');
    const tabs = bar.locator('a, button');
    await expect(tabs).toHaveCount(3);
    for (const label of ['Source', 'Deploy', 'Trace']) await expect(bar).toContainText(label);
    for (const tab of await tabs.all()) {
      const box = await tab.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByRole('banner').getByRole('link', { name: './menu.ts' })).toBeHidden();
    await shop.import('Mate Compiler Tonic', 3);
    await expect(tabs.nth(1)).toContainText('3');
    await tabs.nth(1).click();
    await expect(shop.cart).toBeVisible();
    expect((await shop.cart.boundingBox()).width).toBe(390);
    await page.keyboard.press('Escape');
    await tabs.nth(2).click();
    await expect(page).toHaveURL(/\/p\/lookup/);
  });
});

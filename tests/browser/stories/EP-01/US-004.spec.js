const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-004 DEMO MODE banner', () => {
  for (const address of ['/', '/p/menu', '/p/lookup', '/p/not-found', '/p/error/ERR-20260101-000000-0000']) {
    test('is on ' + address, async ({ page, shop }) => {
      await shop.open(address, '.demo-banner');
      const banner = page.locator('.demo-banner');
      await expect(banner).toContainText('Payments, kitchen and delivery are simulated. No real orders, no real charges.');
      await expect(banner.locator('a, button')).toHaveCount(0);
      expect(Math.round((await banner.boundingBox()).height)).toBe(32);
    });
  }

  test('is one short line on a phone', async ({ page, shop }) => {
    await page.setViewportSize(phone);
    await shop.open('/');
    await expect(page.locator('.demo-banner')).toContainText('DEMO MODE');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

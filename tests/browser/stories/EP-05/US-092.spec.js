const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-092 Empty-cart redirect', () => {
  test('an empty cart cannot be checked out', async ({ page, shop }) => {
    await page.goto('/p/checkout');
    await expect(page).toHaveURL(/\/p\/menu/, { timeout: 15_000 });
    await shop.expectToast(/MANIFEST\.LOCK is empty/);
  });
});

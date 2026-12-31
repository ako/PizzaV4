const { test, expect, expectLikePrototype, phone, desktop } = require('../../support/test');

test.describe('US-134 Invalid tracking link', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open(`/p/track/${'0'.repeat(32)}`);
      await expect(page.getByRole('main')).toContainText('ERROR 404 // DEPLOYMENT_NOT_FOUND');
      await expectLikePrototype(page, 'tracking-invalid', width);
    });
  }

  test('leads to the lookup and the home page', async ({ page, shop }) => {
    await shop.open('/p/track/nonsense');
    await expect(page.getByRole('main')).not.toContainText(/MX-\d/);
    await page.getByRole('link', { name: 'Find my order' }).click();
    await expect(page).toHaveURL(/\/p\/lookup/);
    await shop.open('/p/track/nonsense');
    await page.getByRole('link', { name: 'Go to the home page' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Architect/i);
  });
});

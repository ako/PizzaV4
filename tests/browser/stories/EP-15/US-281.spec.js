const { test, expect, expectLikePrototype, phone, desktop, tablet } = require('../../support/test');

test.describe('US-281 Page not found (404)', () => {
  for (const { width, height } of [desktop, tablet, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open('/p/account/orders', '.err-page');
      await expectLikePrototype(page, 'not-found', width);
    });
  }

  for (const path of ['/p/account', '/p/admin/orders', '/p/configure/no-such-pizza', '/p/order/MX-1014']) {
    test(`${path} is not a page`, async ({ page }) => {
      await page.goto(path);
      const main = page.getByRole('main');
      await expect(main).toContainText('CRUST_NOT_FOUND');
      await expect(main).toContainText("The page or record you asked for doesn't exist.");
      await expect(page.getByText('DEMO MODE //')).toBeVisible();
      await page.getByRole('link', { name: 'Go to the home page' }).click();
      await expect(page).toHaveTitle('Git Pizza MxDev — Architect Your Perfect Crust');
    });
  }

  test('works without its picture', async ({ page, shop }) => {
    await page.route('**/error-crust-not-found.png', (route) => route.abort());
    await shop.open('/p/not-found', '.err-page');
    await expect(page.getByRole('link', { name: 'Go to the home page' })).toBeVisible();
  });
});

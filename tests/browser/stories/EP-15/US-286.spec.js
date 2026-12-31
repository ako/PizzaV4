const { test, expect } = require('../../support/test');

const MESSAGE = 'Your session expired. Your manifest was cleared.';

test.describe('US-286 Session expiry', () => {
  test('a new visit starts empty, says that the cart was lost, and still finds the order', async ({ page, shop, context }) => {
    await shop.exampleB();
    const { token } = await shop.trackNewOrder();
    await shop.import('The Root Pizza');
    await page.waitForTimeout(1500);
    await context.clearCookies(); // what remains when the session is gone
    await shop.open('/p/menu/pizzas.json', 'article');
    await expect(page.getByRole('button', { name: 'Cart (manifest), 0 items' })).toBeVisible();
    await shop.expectToast(MESSAGE);
    await page.goto(`/p/track/${token}`);
    await expect(page.locator('.trk-head')).toBeVisible();
    expect(await page.evaluate(() => window.shownToasts.join())).not.toContain(MESSAGE);
  });

  test('says nothing when nothing was lost', async ({ page, shop, context }) => {
    await shop.open('/', 'main');
    await page.waitForTimeout(1500);
    await context.clearCookies();
    await shop.open('/', 'main');
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.shownToasts.join())).not.toContain(MESSAGE);
  });
});

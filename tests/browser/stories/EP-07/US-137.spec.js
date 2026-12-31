const { test, expect } = require('../../support/test');

test.describe('US-137 Completed order view', () => {
  for (const [number, badge, text] of [['MX-1014', 'DEPLOYED', /Delivered at \d\d:\d\d/], ['MX-1015', 'PULLED', /Picked up at \d\d:\d\d/]]) {
    test(`${number} is ${badge}`, async ({ page, shop }) => {
      await shop.lookUp(number, 'jordan.lee@example.com');
      await shop.expectStatus(badge);
      const main = page.locator('.page').last();
      await expect(main).toContainText(text);
      await expect(page.getByRole('button', { name: 'View receipt' })).toBeVisible();
      await expect(page.getByRole('button', { name: /order again|re-?order|Cancel order|Rollback|Retry/i })).toHaveCount(0);
      if (badge === 'DEPLOYED') await expect(page.getByRole('log')).toContainText('[DEPLOY] Delivered. Enjoy your build!');
    });
  }
});

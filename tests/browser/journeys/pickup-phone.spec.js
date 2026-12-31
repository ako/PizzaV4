const { test, expect, phone } = require('../support/test');
const { speed } = require('../support/server');

test('E2E-06 a guest with a phone picks the order up', async ({ page, shop }) => {
  test.setTimeout(500_000);
  await page.setViewportSize(phone);
  const noSideways = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const tab = (name) => page.locator('.bottom-nav').getByText(name).click();
  await shop.open('/');
  await noSideways();
  await tab('Source');
  await page.waitForURL(/\/p\/menu/);
  await shop.configure('low-mem-garden');
  await noSideways();
  await shop.addToCart();
  await shop.import('Lemon Lint Soda');
  await shop.expectCount(2);
  await tab('Deploy');
  await expect(shop.line('Low-Mem Garden')).toBeVisible();
  await noSideways();
  await shop.openCheckout();
  await shop.choosePickup();
  await shop.fillCheckout({ address: null });
  await page.getByRole('radio', { name: /Google Pay/ }).click();
  await shop.settled();
  await expect(page.locator('main')).toContainText('$21.99');
  await noSideways();
  await shop.executeOrder.click();
  await page.waitForURL(/\/p\/pay\//);
  await shop.confirmed();
  await noSideways();
  await page.getByRole('button', { name: 'Track this order' }).click(); // the sheet covers the tabs, as in the prototype
  await page.waitForURL(/\/p\/track\//);
  await shop.expectStatus('READY_TO_PULL', 420_000 / Math.max(1, speed / 3));
  await page.setViewportSize({ width: 844, height: 390 });
  await noSideways();
  await shop.expectStatus('PULLED', 200_000);
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');
const { whileSoldOut } = require('../../support/server');

test.describe('US-095 Item became unavailable during checkout', () => {
  test('no order is created, and the product is named', async ({ page, shop }) => {
    await shop.import('Lava Exception Cake');
    await shop.import('The Root Pizza');
    await shop.openCheckout();
    await shop.fillCheckout();
    await whileSoldOut('lava-exception-cake', async () => {
      await shop.executeOrder.click();
      await shop.settled();
      await expect(page).toHaveURL(/\/p\/checkout/);
      await expect(page.getByRole('main')).toContainText('Some items in your manifest are no longer available.');
      await page.getByRole('button', { name: 'Review the cart' }).click();
      await expect(shop.line('Lava Exception Cake')).toContainText('OUT_OF_STOCK');
    });
  });
});

const { test, expect } = require('../../support/test');

test.describe('US-121 Open the tracking page', () => {
  test('in another browser with the link, but not by its number', async ({ page, shop, otherShop }) => {
    await shop.exampleB();
    const { number, token } = await shop.trackNewOrder();
    const head = page.locator('.trk-head');
    await expect(head).toContainText('DEPLOYMENT_STATUS');
    await expect(head).toContainText(/ORDER: MX-\d+ \| COMMIT: #[0-9a-f]{7} \| PLACED: \d{4}-\d\d-\d\d \d\d:\d\d \| DELIVERY/);
    await otherShop.open(`/p/track/${token}`, '.trk');
    await expect(otherShop.page.locator('.trk-head')).toContainText(number);
    for (const path of [`/p/order/${number}`, `/p/order/${number.slice(3)}`]) {
      await otherShop.page.goto(path);
      await expect(otherShop.page.getByRole('main')).toContainText('CRUST_NOT_FOUND');
    }
  });
});

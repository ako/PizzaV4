const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-097 Delivery preview map', () => {
  test('marks the destination inside the zone only', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    const pin = page.locator('.map-pin.dest');
    await expect(page.locator('.map-pin.store')).toBeVisible();
    await expect(pin).toHaveCount(0);
    await page.getByLabel('ZIP_CODE').fill('94105');
    await expect(pin).toBeVisible();
    await expect(page.getByRole('main')).toContainText('2.8 mi');
    await page.getByLabel('ZIP_CODE').fill('94121');
    await expect(pin).toHaveCount(0);
    await expect(page.locator('.map-base')).toHaveAttribute('src', /map-sf-dark\.jpg/);
  });
});

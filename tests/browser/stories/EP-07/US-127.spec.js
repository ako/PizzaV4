const { test, expect } = require('../../support/test');

test.describe('US-127 Courier and oven information', () => {
  test('names the oven and the courier, without contact options', async ({ page, shop }) => {
    test.setTimeout(120_000);
    await shop.exampleB();
    await shop.trackNewOrder();
    await expect(page.locator('.stage-detail')).toContainText(/OVEN_0\d::[A-Z]+/, { timeout: 40_000 });
    const card = page.locator('.courier:not(.map-pin)');
    await expect(card).toContainText(/\w+ \/\/ [\w-]+/, { timeout: 90_000 });
    await expect(card).toContainText(/scooter|bike|car/i);
    await expect(card.getByRole('button')).toHaveCount(0);
    await expect(page.locator('.trk a[href^="tel:"]')).toHaveCount(0);
  });
});

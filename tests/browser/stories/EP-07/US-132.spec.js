const { test, expect } = require('../../support/test');

test.describe('US-132 Pickup tracking', () => {
  test('ready at the counter, then picked up', async ({ page, shop }) => {
    test.setTimeout(120_000);
    await shop.import('The Root Pizza');
    await shop.trackNewOrder({ pickup: true });
    const main = page.locator('.page').last();
    await expect(main).toContainText('Git Pizza MxDev — Mission Kitchen');
    await expect(main).toContainText(/READY_FOR_PICKUP_AT\s*\d\d:\d\d/);
    await shop.expectStatus('READY_TO_PULL', 90_000);
    await expect(main).toContainText('Ready at the counter — 2140 Folsom Street');
    await expect(main).toContainText(/Show your commit hash #[0-9a-f]{7}\./);
    await shop.expectStatus('PULLED', 60_000);
    await expect(main).toContainText(/Picked up at \d\d:\d\d/);
  });
});

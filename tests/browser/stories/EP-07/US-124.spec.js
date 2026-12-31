const { test, expect } = require('../../support/test');
const { simulationLog, speed } = require('../../support/server');

test.describe('US-124 Automatic refresh', () => {
  test('shows a change within five seconds without a reload', async ({ page, shop }) => {
    test.skip(speed !== 10, 'takes minutes at speed 1');
    test.setTimeout(300_000);
    await shop.exampleB();
    const { number } = await shop.trackNewOrder();
    await page.evaluate(() => { window.isSamePage = true; });
    for (const [badge, status] of [['BAKING', 'BAKING'], ['IN_TRANSIT', 'OUT_FOR_DELIVERY'], ['DEPLOYED', 'DELIVERED']]) {
      await shop.expectStatus(badge, 200_000);
      const seen = Date.now();
      const change = simulationLog().findLast((line) => line.text.startsWith(`ORDER ${number} `) && line.text.includes(`-> ${status} `));
      // The log is written in the time zone of the server, like Date.now() of this process.
      expect(seen - change.time, status).toBeLessThan(6000);
    }
    expect(await page.evaluate(() => window.isSamePage)).toBe(true);
  });
});

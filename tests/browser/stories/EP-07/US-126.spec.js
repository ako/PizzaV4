const { test, expect } = require('../../support/test');

test.describe('US-126 Simulated map with the courier', () => {
  test('the courier rides from the store to the address', async ({ page, shop }) => {
    test.setTimeout(240_000);
    const hosts = new Set();
    page.on('request', (request) => hosts.add(new URL(request.url()).host));
    await shop.exampleB();
    await shop.trackNewOrder();
    const map = page.locator('.map-well'), courier = page.locator('.map-pin.courier');
    await expect(map).toContainText('MISSION_KITCHEN');
    await expect(map).toContainText(/500 Howard Street/i);
    await expect(courier).toHaveCount(0);
    await shop.expectStatus('IN_TRANSIT', 200_000);
    const left = () => courier.evaluate((one) => parseFloat(one.style.left));
    const start = await left();
    await expect.poll(left, { timeout: 30_000 }).toBeGreaterThan(start);
    expect([...hosts]).toEqual([new URL(page.url()).host]);
  });

  test('no map for pickup', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.trackNewOrder({ pickup: true });
    await expect(page.locator('.map-well')).toHaveCount(0);
    await expect(page.locator('.trk')).toContainText('2140 Folsom Street');
  });
});

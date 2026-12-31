const { test, expect } = require('../../support/test');
const { query, simulationLog, withLastReset } = require('../../support/server');

test.describe('US-270 Reset the demo', () => {
  test('the server log tells who reset the demo and how long it took', () => {
    const lines = simulationLog().map((line) => line.text), end = lines.findLast((text) => text.startsWith('RESET end'));
    expect(lines.findLast((text) => text.startsWith('RESET start'))).toMatch(/^RESET start by (startup|scheduled|initial-seed)$/);
    const [, orders, duration] = end.match(/^RESET end orders=(\d+) duration=([\d.]+)s$/);
    expect(Number(orders)).toBeGreaterThan(0);
    expect(Number(duration)).toBeLessThanOrEqual(60);
  });

  test('the menu, the coupons, the ovens and the couriers are those of the seed', () => {
    const [products] = query("SELECT count(*) AS n FROM Catalog.Product AS p WHERE p.Status = 'PUBLISHED'");
    expect(Number(products.n)).toBe(25);
    expect(query("SELECT i.Code AS name FROM Catalog.Ingredient AS i WHERE i.IsInStock = false")).toEqual([{ name: 'jalapeno' }]);
    expect(query("SELECT v.Code AS code FROM Orders.Oven AS v WHERE v.Status = 'ONLINE'")).toHaveLength(2);
    expect(Number(query("SELECT count(*) AS n FROM Orders.Courier AS c")[0].n)).toBe(5);
    expect(Number(query("SELECT max(o.OrderNumber) AS n FROM Orders.CustomerOrder AS o")[0].n)).toBeGreaterThan(1047);
  });

  test('no address of the app starts a reset', async ({ page }) => {
    const [before] = query('SELECT s.LastResetAt AS moment FROM Simulation.SimulationSettings AS s');
    for (const path of ['/p/reset', '/p/admin', '/reset', '/rest/reset', '/api/reset', '/ws/reset']) await page.request.get(path, { failOnStatusCode: false });
    expect(query('SELECT s.LastResetAt AS moment FROM Simulation.SimulationSettings AS s')).toEqual([before]);
  });

  test('a visitor hears of a reset within five seconds, on a fresh page', async ({ page, shop }) => {
    test.skip(process.env.ALONE !== 'true', 'every open page reacts to it: run with ALONE=true and one worker');
    await shop.import('The Root Pizza');
    await withLastReset(async () => {
      await shop.expectToast(/^.*Demo data was reset by the system at \d\d:\d\d\. Your cart and session data were cleared\..*$/);
      await expect(page).toHaveTitle('Git Pizza MxDev — Architect Your Perfect Crust');
    });
  });
});

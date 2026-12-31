const { test, expect } = require('../../support/test');
const { query, simulationLog, logPosition, speed } = require('../../support/server');

const OPEN = "o.Status != 'DELIVERED' AND o.Status != 'PICKED_UP' AND o.Status != 'CANCELLED'";

test.describe('US-265 Order traffic generator', () => {
  test('a new customer about every 120 seconds, never more than eight open', async () => {
    test.setTimeout(400_000);
    const from = logPosition();
    const spawned = () => simulationLog(from).filter((line) => line.text.startsWith('SPAWN '));
    await expect.poll(() => spawned().length, { timeout: 380_000 }).toBeGreaterThanOrEqual(2);
    for (const line of spawned()) expect(line.text).toMatch(/^SPAWN MX-\d+ (DELIVERY 94\d{3}|PICKUP COUNTER) items=[1-9]\d*$/);
    const [first, second] = spawned();
    expect((second.time - first.time) / 1000).toBeGreaterThanOrEqual(120 * 0.8 / speed - 2);
    const [{ total }] = query(`SELECT count(*) AS total FROM Orders.CustomerOrder AS o WHERE o."Source" = 'SIMULATOR' AND ${OPEN}`);
    expect(Number(total)).toBeLessThanOrEqual(8);
  });

  test('orders only what the shop can make', () => {
    const lines = query("SELECT l.ProductName AS name FROM Orders.OrderLine AS l INNER JOIN l/Orders.OrderLine_CustomerOrder/Orders.CustomerOrder AS o WHERE o.\"Source\" = 'SIMULATOR' AND l.ProductName = 'Tiramisu Stack'");
    expect(lines).toEqual([]);
    const extras = query("SELECT m.ModifierKey AS code FROM Orders.OrderLineModifier AS m INNER JOIN m/Orders.OrderLineModifier_OrderLine/Orders.OrderLine/Orders.OrderLine_CustomerOrder/Orders.CustomerOrder AS o WHERE o.\"Source\" = 'SIMULATOR' AND m.ModifierType = 'ADD' AND m.ModifierKey = 'jalapeno'");
    expect(extras).toEqual([]);
  });

  test('the order of a simulated customer cannot be found', async ({ page, shop }) => {
    const [order] = query("SELECT o.OrderNumber AS n, o.ContactEmail AS email FROM Orders.CustomerOrder AS o WHERE o.\"Source\" = 'SIMULATOR' ORDER BY o.OrderNumber DESC LIMIT 1");
    await shop.lookUp(`MX-${order.n}`, order.email);
    await expect(page.getByRole('alert').filter({ hasText: 'No order found.' })).toBeVisible();
  });
});

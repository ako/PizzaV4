const { test, expect } = require('../../support/test');
const { query, simulationLog, logPosition, speed } = require('../../support/server');

test.describe('US-194 Automatic kitchen run by the simulator', () => {
  test('bakes, checks and seals an order in the time of the settings', async ({ page, shop }) => {
    test.setTimeout(300_000);
    const from = logPosition();
    await shop.exampleB();
    const { number } = await shop.trackNewOrder();
    const passed = (from1, to) => simulationLog(from).find((line) => line.text === `ORDER ${number} ${from1} -> ${to} by sim/kitchen-auto`);
    await expect.poll(() => passed('QA_CHECK', 'READY_FOR_DISPATCH'), { timeout: 240_000 }).toBeTruthy();
    const baking = passed('QUEUED', 'BAKING'), checking = passed('BAKING', 'QA_CHECK'), ready = passed('QA_CHECK', 'READY_FOR_DISPATCH');
    const seconds = (a, b) => (b.time - a.time) / 1000;
    expect(Math.abs(seconds(baking, checking) - 90 / speed)).toBeLessThanOrEqual(2);
    expect(Math.abs(seconds(checking, ready) - 30 / speed)).toBeLessThanOrEqual(2);
    const [order] = query(`SELECT o.QaSlicedDone AS a, o.QaExtrasDone AS b, o.QaSealedDone AS c FROM Orders.CustomerOrder AS o WHERE o.OrderNumber = ${number.slice(3)}`);
    expect(order).toEqual({ a: true, b: true, c: true });
  });

  test('never sends an order back from the quality check', () => {
    expect(simulationLog().filter((line) => line.text.includes('QA_CHECK -> QUEUED'))).toEqual([]);
  });

  test('never has more orders in an oven than it holds', () => {
    const used = query('SELECT v.Code AS oven, v.CapacityOrders AS room, count(o.ID) AS used FROM Orders.CustomerOrder AS o INNER JOIN o/Orders.CustomerOrder_Oven/Orders.Oven AS v WHERE o.Status = \'BAKING\' GROUP BY v.Code, v.CapacityOrders');
    for (const oven of used) expect(Number(oven.used)).toBeLessThanOrEqual(Number(oven.room));
  });
});

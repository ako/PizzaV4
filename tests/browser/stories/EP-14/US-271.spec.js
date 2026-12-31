const { test, expect } = require('../../support/test');
const { query, simulationLog } = require('../../support/server');

test.describe('US-271 Live log lines for every step', () => {
  test('a delivered order has every line, with real values', async ({ page, shop }) => {
    test.setTimeout(900_000);
    await shop.exampleB();
    const { number } = await shop.trackNewOrder();
    const id = number.slice(3);
    await expect.poll(() => query(`SELECT o.Status AS status FROM Orders.CustomerOrder AS o WHERE o.OrderNumber = ${id}`)[0].status, { timeout: 800_000, intervals: [2000] }).toBe('DELIVERED');
    const lines = query(`SELECT e.Tag AS tag, e.Message AS text, e.IsCustomerVisible AS visible FROM Orders.OrderLogEntry AS e INNER JOIN e/Orders.OrderLogEntry_CustomerOrder/Orders.CustomerOrder AS o WHERE o.OrderNumber = ${id} ORDER BY e.Seq`);
    const text = lines.map((line) => `[${line.tag}] ${line.text}`);
    for (const expected of [
      new RegExp(`^\\[INIT\\] Order ${number} staged\\. Commit #[0-9a-f]{7} signed\\.$`), /^\[PAYMENT\] Handshake with payment gateway/, /^\[PAYMENT\] Payment confirmed\. TxID txn_sim_[0-9a-f]{12}$/,
      /^\[KITCHEN\] Order queued at position \d+\.$/, /^\[OVEN\] Entered (OVEN_01 at 850|OVEN_02 at 780)°F\. Bake timer \d\d:\d\d\.$/, /^\[OVEN\] Pulled from OVEN_0\d after \d\d:\d\d\.$/, /^\[QA\] Passed: \d+ slices/,
      /^\[ROUTER\] Courier .+ \/\/ .+ assigned/, /^\[ROUTER\] Handed over to .+ \/\/ .+\.$/, /^\[COURIER\] On the way\. Distance 2\.8 mi\.$/, /^\[DEPLOY\] Delivered\. Enjoy your build!$/,
    ]) expect(text.filter((line) => expected.test(line)), String(expected)).toHaveLength(1);
    const steps = simulationLog().filter((line) => line.text.startsWith(`ORDER ${number} `)).map((line) => line.text.replace(`ORDER ${number} `, '').replace(/ by .*/, ''));
    expect(steps.slice(-6)).toEqual(['PAYMENT_PENDING -> QUEUED', 'QUEUED -> BAKING', 'BAKING -> QA_CHECK', 'QA_CHECK -> READY_FOR_DISPATCH', 'READY_FOR_DISPATCH -> OUT_FOR_DELIVERY', 'OUT_FOR_DELIVERY -> DELIVERED']);
  });

  test('the server log holds no contact data or tracking tokens', () => {
    const text = simulationLog().map((line) => line.text).join('\n');
    expect(text).not.toMatch(/@|Street|\(\d{3}\) \d{3}-\d{4}|[0-9a-f]{32}/);
    for (const line of simulationLog().filter((one) => /^(ORDER|COURIER)/.test(one.text))) {
      expect(line.text).toMatch(/^(ORDER MX-\d+ [A-Z_]* ?-> [A-Z_]+ by \S+|COURIER CU-0\d [A-Z_]+ -> [A-Z_]+( order=MX-\d+)?)$/);
    }
  });
});

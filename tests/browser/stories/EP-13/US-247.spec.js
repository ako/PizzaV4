const { test, expect } = require('../../support/test');
const { query, simulationLog, logPosition, speed } = require('../../support/server');

test.describe('US-247 Automatic dispatch and courier trips', () => {
  test('a courier fetches the order, delivers it and returns', async ({ page, shop }) => {
    test.setTimeout(900_000);
    const from = logPosition();
    await shop.exampleB(); // to 94105
    const { number } = await shop.trackNewOrder();
    const line = (pattern) => simulationLog(from).find((one) => pattern.test(one.text));
    const wait = async (pattern) => { await expect.poll(() => line(pattern), { timeout: 600_000 }).toBeTruthy(); return line(pattern); };
    // Durations are rounded up to whole seconds (lifecycle 7.2).
    const seconds = (a, b) => (b.time - a.time) / 1000;
    const assigned = await wait(new RegExp(`^COURIER CU-0[1-4] AVAILABLE -> TO_STORE order=${number}$`));
    const code = assigned.text.split(' ')[1];
    const atStore = await wait(new RegExp(`^COURIER ${code} TO_STORE -> AT_STORE order=${number}$`));
    const leaving = await wait(new RegExp(`^COURIER ${code} AT_STORE -> DELIVERING order=${number}$`));
    const done = await wait(new RegExp(`^COURIER ${code} DELIVERING -> RETURNING order=${number}$`));
    expect(Math.abs(seconds(assigned, atStore) - Math.ceil(30 / speed))).toBeLessThanOrEqual(2);
    expect(Math.abs(seconds(atStore, leaving) - Math.ceil(5 / speed))).toBeLessThanOrEqual(2);
    expect(Math.abs(seconds(leaving, done) - Math.ceil(172 / speed))).toBeLessThanOrEqual(2);
    await expect.poll(() => simulationLog(from).filter((one) => one.time > done.time && one.text.startsWith(`COURIER ${code} RETURNING -> AVAILABLE`)).length, { timeout: 240_000 }).toBeGreaterThan(0);
    const back = simulationLog(from).find((one) => one.time > done.time && one.text.startsWith(`COURIER ${code} RETURNING -> AVAILABLE`));
    expect(Math.abs(seconds(done, back) - Math.ceil(172 / speed))).toBeLessThanOrEqual(2);
  });

  test('orders get their courier in the order in which they were ready', () => {
    const all = simulationLog(), lines = all.slice(all.findLastIndex((one) => one.text.startsWith('RESET end')) + 1); // order numbers start again after a reset
    const numbers = (pattern) => lines.map((one) => one.text.match(pattern)?.[1]).filter(Boolean);
    const assigned = numbers(/AVAILABLE -> TO_STORE order=(MX-\d+)/), ready = numbers(/^ORDER (MX-\d+) QA_CHECK -> READY_FOR_DISPATCH/);
    const both = ready.filter((number) => assigned.includes(number));
    expect(assigned.filter((number) => both.includes(number))).toEqual(both);
  });

  test('CU-05 is off duty and never rides', () => {
    expect(query("SELECT c.Status AS status FROM Orders.Courier AS c WHERE c.Code = 'CU-05'")).toEqual([{ status: 'OFF_DUTY' }]);
    expect(simulationLog().filter((line) => line.text.startsWith('COURIER CU-05'))).toEqual([]);
  });
});

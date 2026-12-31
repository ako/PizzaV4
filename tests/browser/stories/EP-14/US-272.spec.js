const { test, expect } = require('../../support/test');
const { query, simulationLog, logPosition, speed } = require('../../support/server');

test.describe('US-272 Simulated pickup arrival', () => {
  test('the customer comes 90 seconds after the order is ready', async ({ page, shop }) => {
    test.setTimeout(400_000);
    const from = logPosition();
    await shop.import('The Root Pizza');
    const { number } = await shop.trackNewOrder({ pickup: true });
    await expect(page.getByRole('button', { name: /pick(ed)? up|collect/i })).toHaveCount(0);
    await shop.expectStatus('PULLED', 380_000);
    await expect(page.locator('.page').last()).toContainText(/Picked up at \d\d:\d\d/);
    const find = (text) => simulationLog(from).find((line) => line.text === `ORDER ${number} ${text}`);
    const ready = find('QA_CHECK -> READY_FOR_PICKUP by sim/kitchen-auto'), collected = find('READY_FOR_PICKUP -> PICKED_UP by sim/pickup');
    expect(Math.abs((collected.time - ready.time) / 1000 - 90 / speed)).toBeLessThanOrEqual(2);
    expect(query(`SELECT e.EventType AS kind FROM Simulation.SimulationEvent AS e WHERE e.EventType = 'PICKUP_COMPLETED' AND e.Message LIKE '%${number}%'`)).toHaveLength(1);
  });
});

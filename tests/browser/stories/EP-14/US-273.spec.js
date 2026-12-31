const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

// The rules are tested in tests/US-273-housekeeping.test.mdl; here is what they leave in the running app.
test.describe('US-273 Housekeeping of old simulated orders', () => {
  test('orders of guests stay, however old', () => {
    const [{ n }] = query("SELECT count(*) AS n FROM Orders.CustomerOrder AS o WHERE o.\"Source\" = 'GUEST' AND o.OrderNumber <= 1018");
    expect(Number(n)).toBe(18);
  });

  test('an event only tells of a run that removed something', () => {
    for (const event of query("SELECT e.Message AS text FROM Simulation.SimulationEvent AS e WHERE e.EventType = 'HOUSEKEEPING'")) {
      expect(event.text).toMatch(/^Housekeeping removed \d+ simulated orders and \d+ events older than 24 h\.$/);
      expect(event.text).not.toContain('removed 0 simulated orders and 0 events');
    }
  });
});

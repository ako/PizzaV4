const { test, expect } = require('../../support/test');
const { simulationLog, logPosition, speed } = require('../../support/server');

test.describe('US-114 Simulated customers pay through the same gateway', () => {
  test.skip(speed !== 10, 'waits for simulated customers');
  test('spawned, then paid at the first attempt', async () => {
    test.setTimeout(90_000);
    const start = logPosition();
    await expect.poll(() => {
      const texts = simulationLog(start).map((line) => line.text);
      const spawned = texts.map((text) => (text.match(/^SPAWN (MX-\d+)/) || [])[1]).filter(Boolean);
      return spawned.some((number) => texts.includes(`ORDER ${number} PAYMENT_PENDING -> QUEUED by sim/payment-gateway`));
    }, { timeout: 80_000 }).toBe(true);
    const all = simulationLog().map((line) => line.text);
    const spawned = new Set(all.map((text) => (text.match(/^SPAWN (MX-\d+)/) || [])[1]).filter(Boolean));
    // Numbers start again after a reset, so only the lines since the last reset count.
    const recent = all.slice(all.findLastIndex((text) => text.startsWith('RESET end')) + 1);
    const recentSpawned = new Set(recent.map((text) => (text.match(/^SPAWN (MX-\d+)/) || [])[1]).filter((number) => spawned.has(number)));
    expect(recent.filter((text) => / PAYMENT_PENDING -> PAYMENT_FAILED/.test(text) && recentSpawned.has(text.split(' ')[1]))).toEqual([]);
  });
});

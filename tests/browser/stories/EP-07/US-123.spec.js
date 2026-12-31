const { test, expect } = require('../../support/test');

test.describe('US-123 Live order log (bash — track.log)', () => {
  test('grows with the order, oldest first', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.trackNewOrder();
    const log = page.getByRole('log', { name: 'Order log lines' });
    await expect(log).toContainText(/\[OVEN\] Entered OVEN_0\d at \d{3}°F\. Bake timer \d\d:\d\d\./, { timeout: 30_000 });
    const text = await log.textContent();
    const at = ['[PAYMENT] Payment confirmed.', '[KITCHEN] Order queued at position', '[OVEN] Entered'].map((line) => text.indexOf(line));
    expect(at.every((position) => position >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(text).toMatch(/^\s*\[\d\d:\d\d:\d\d\] \[/);
    expect(text).not.toMatch(/\[OPS\]|DEBUG/);
  });

  test('an order the store cancelled shows no internal lines', async ({ page, shop }) => {
    await shop.lookUp('MX-1025', 'kevin.nguyen@example.net');
    const log = page.getByRole('log', { name: 'Order log lines' });
    await expect(log).toContainText('[ROLLBACK] Order cancelled by the store. Refund issued.');
    expect(await log.innerText()).not.toMatch(/\[OPS\]|DEBUG/);
  });
});

const { test, expect } = require('../../support/test');
const { speed } = require('../../support/server');

const seconds = (text) => { const [, m, s] = text.match(/(\d\d):(\d\d)/); return Number(m) * 60 + Number(s); };

test.describe('US-125 ETA countdown', () => {
  test('ticks, and is gone when the order is delivered', async ({ page, shop }) => {
    test.setTimeout(240_000);
    await shop.exampleB();
    await shop.trackNewOrder();
    const eta = page.locator('.eta-row');
    await expect(eta).toContainText(/ESTIMATED_ETA\s*\d\d:\d\d\s*~\d\d:\d\d/);
    const before = seconds(await eta.innerText());
    await page.waitForTimeout(3000);
    expect(seconds(await eta.innerText())).toBeLessThan(before);
    test.skip(speed !== 10, 'the rest takes minutes at speed 1');
    await shop.expectStatus('DEPLOYED', 200_000);
    await expect(eta).not.toContainText(/~\d\d:\d\d/);
  });

  test('halfway to 94105: 01:26 and 1.4 mi', async ({ page, shop }) => {
    test.skip(speed !== 1, 'needs the simulation at speed 1');
    test.setTimeout(420_000);
    await shop.exampleB();
    await shop.trackNewOrder();
    await shop.expectStatus('BAKING', 120_000);
    await expect(page.locator('.stage-detail').getByRole('progressbar', { name: 'Bake progress' })).toHaveAttribute('aria-valuenow', /^(4[89]|5[0-3])$/, { timeout: 60_000 });
    await shop.expectStatus('IN_TRANSIT', 240_000);
    const route = page.getByRole('progressbar', { name: 'Route progress' });
    await expect(route).toHaveAttribute('aria-valuenow', /^(49|50|51)$/, { timeout: 120_000 });
    const eta = page.locator('.eta-row'), percent = Number(await route.getAttribute('aria-valuenow'));
    expect(Math.abs(seconds(await eta.innerText()) - 172 * (100 - percent) / 100)).toBeLessThanOrEqual(5);
    await expect(eta).toContainText('1.4 mi');
  });
});

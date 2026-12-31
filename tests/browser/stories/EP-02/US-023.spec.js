const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-023 Live demo KPIs on the home page', () => {
  test('shows four numbers calculated from the orders, and follows them', async ({ page, shop }) => {
    test.setTimeout(90_000);
    await shop.open('/', '.kpis');
    const deployed = page.getByRole('group', { name: /^Orders completed today: \d+/ });
    const count = async () => Number((await deployed.getAttribute('aria-label')).match(/: (\d+)/)[1]);
    await expect(page.getByRole('group', { name: /^Average time .*: (\d\d:\d\d|—)/ })).toBeVisible();
    await expect(page.getByRole('group', { name: /^Kitchen load: \d of 6 oven slots busy, \d+%/ })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Couriers on duty: 4' })).toBeVisible();
    const before = await count();
    const [row] = query("SELECT count(*) AS N FROM Orders.CustomerOrder WHERE Status = 'DELIVERED' OR Status = 'PICKED_UP'");
    expect(Number(Object.values(row)[0])).toBeGreaterThanOrEqual(before);
    await expect.poll(count, { message: 'a completed simulated order is counted without a reload', timeout: 60_000 }).toBeGreaterThan(before);
  });

  test('the browser receives numbers only', async ({ page, shop }) => {
    const answers = [];
    page.on('response', async (response) => { if (response.url().includes('/xas/')) answers.push(await response.text().catch(() => '')); });
    await shop.open('/', '.kpis');
    await page.waitForTimeout(6000);
    expect(answers.join('')).not.toMatch(/@example\.|"(ContactEmail|AddressLine1|TrackingToken)":\{"value"/);
  });
});

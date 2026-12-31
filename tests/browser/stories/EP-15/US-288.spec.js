const { test, expect } = require('../../support/test');
const { query, speed } = require('../../support/server');

test.describe('US-288 Busy states and double-submit protection', () => {
  test('a double click places one order; the button is busy meanwhile', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    const name = 'Double ' + Date.now();
    await shop.fillCheckout({ contact: { name, email: 'double@example.com', phone: '(415) 555-0199' } });
    await page.route('**/xas/**', async (route) => { await new Promise((resolve) => setTimeout(resolve, 600)); await route.continue().catch(() => {}); });
    await shop.executeOrder.dblclick();
    await expect(page.locator('button[disabled], button[aria-disabled=true], button[aria-busy=true]').filter({ hasText: /Execut|Staging|Deploying|…/ }).first()).toBeVisible();
    await page.waitForURL(/\/p\/pay\//);
    expect(query(`SELECT o.OrderNumber AS n FROM Orders.CustomerOrder AS o WHERE o.ContactName = '${name}'`)).toHaveLength(1);
  });

  test('a double click on the rollback cancels and refunds once', async ({ page, shop }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    const { token } = await shop.trackNewOrder();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).dblclick({ noWaitAfter: true });
    await shop.expectStatus('ROLLED_BACK');
    expect(query(`SELECT c.ToStatus AS status FROM Orders.OrderStatusChange AS c INNER JOIN c/Orders.OrderStatusChange_CustomerOrder/Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}' AND c.ToStatus = 'CANCELLED'`)).toHaveLength(1);
  });

  test('a slow page shows that it is loading', async ({ page }) => {
    await page.route('**/xas/**', async (route) => { await new Promise((resolve) => setTimeout(resolve, 2500)); await route.continue().catch(() => {}); });
    await page.goto('/p/menu/pizzas.json');
    await expect(page.locator('.menu-loading')).toBeVisible({ timeout: 15_000 });
  });
});

const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-287 Connection lost or refresh failure', () => {
  test('a banner, retries, and back to live', async ({ page, shop, context }) => {
    test.setTimeout(120_000);
    await shop.exampleB();
    await shop.trackNewOrder();
    await context.setOffline(true);
    const banner = page.locator('#connection-lost');
    await expect(banner).toContainText('CONNECTION_LOST // Live updates paused. Reconnecting…', { timeout: 20_000 });
    await expect(page.locator('.mx-dialog, .modal-dialog')).toHaveCount(0);
    await context.setOffline(false);
    await expect(banner).toHaveCount(0, { timeout: 10_000 });
    await shop.expectToast('Connection restored. Live updates resumed.');
    await expect(page).toHaveURL(/\/p\/track\//);
  });

  test('an action without a connection is reported and not repeated later', async ({ page, shop, context }) => {
    await shop.exampleB();
    await shop.openCheckout();
    const name = 'Offline ' + Date.now();
    await shop.fillCheckout({ contact: { name, email: 'offline@example.com', phone: '(415) 555-0199' } });
    await context.setOffline(true);
    await shop.executeOrder.click();
    await expect(page.locator('.toast.error').first()).toBeVisible();
    await expect(page.locator('.toast.error').first()).toContainText(/Could not/);
    await context.setOffline(false);
    await page.waitForTimeout(3000);
    expect(query(`SELECT o.OrderNumber AS n FROM Orders.CustomerOrder AS o WHERE o.ContactName = '${name}'`)).toEqual([]);
    await expect(shop.executeOrder).toBeEnabled();
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

const { query } = require('../../support/server');

test.describe('US-091 Place the order (Execute Order --force)', () => {
  test('creates one order with everything in it', async ({ page, shop }) => {
    await shop.exampleA();
    await shop.openCheckout();
    await shop.fillCheckout();
    await expect(shop.executeOrder).toHaveAccessibleName('Place order and pay $68.62');
    await expect(shop.executeOrder).toContainText('Execute Order --force');
    await shop.executeOrder.dblclick();
    await page.waitForURL(/\/p\/pay\//);
    const token = page.url().split('/').pop();
    const [order] = query(`SELECT o.OrderNumber AS n, o.CommitHash AS hash, o.Total AS total, o."Source" AS origin, o.ContactName AS name, o.AddressLine1 AS street FROM Orders.CustomerOrder AS o WHERE o.TrackingToken = '${token}'`);
    expect(order).toMatchObject({ origin: 'GUEST', name: 'Taylor Brooks', street: '500 Howard Street' });
    expect(Number(order.total)).toBe(68.62);
    expect(order.hash).toMatch(/^[0-9a-f]{7}$/);
    expect(query(`SELECT o.OrderNumber AS n FROM Orders.CustomerOrder AS o WHERE o."Source" = 'GUEST' AND o.Total = 68.62 AND o.OrderNumber >= ${order.n} - 1 AND o.OrderNumber <= ${order.n} + 1`)).toHaveLength(1);
    await shop.expectCount(4);
    await expect(page.getByRole('dialog')).toContainText('Handshake with payment gateway (simulated)');
  });

  test('errors are at the field, in a summary, and the first gets the focus', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    await shop.executeOrder.click();
    await expect(page.getByRole('alert').first()).toContainText('Lint failed: 5 env variables need attention.');
    await expect(page.locator('.field.invalid')).toHaveCount(5);
    await expect(page.getByLabel('ADDRESS_LINE_1')).toBeFocused();
  });
});

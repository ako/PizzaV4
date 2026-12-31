const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-069 Totals in the cart', () => {
  test('of worked example B', async ({ shop }) => {
    await shop.exampleB();
    await shop.openCart();
    for (const text of [/Dependencies Subtotal\s*\$21\.49/, /Coupon Subsidy \(GITHUB_STUDENT\)\s*−\$3\.22/, /Pipeline Transit Fee\s*calculated at checkout/, /SALES_TAX\s*calculated at checkout/, /EXEC_TOTAL_OUTPUT\s*before delivery fee, tax and tip\s*\$18\.27/]) await expect(shop.cart).toContainText(text);
    await shop.line('Garlic Knot Loop').getByRole('button', { name: 'Increase quantity' }).click();
    await expect(shop.cart).toContainText(/Dependencies Subtotal\s*\$27\.99/);
    await expect(shop.cart).toContainText('−$4.20');
    await expect(shop.cart).toContainText('$23.79');
  });
});

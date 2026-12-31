const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

const amounts = async (page, rows) => {
  const summary = page.locator('.co-right');
  for (const [label, amount] of rows) await expect(summary).toContainText(new RegExp(label + '\\s*' + amount.replace(/[$.]/g, '\\$&')));
};

test.describe('US-087 Order summary and total', () => {
  test('worked example A', async ({ page, shop }) => {
    await shop.exampleA();
    await shop.openCheckout();
    await amounts(page, [['SUBTOTAL_PAYLOAD', '$55.50'], ['Pipeline Transit Fee', '$0.00'], ['SALES_TAX 8.625 %', '$4.79'], ['Courier tip 15 %', '$8.33'], ['EXEC_TOTAL', '$68.62']]);
    await expect(page.locator('.sum-line')).toHaveCount(3);
    await expect(page.locator('.sum-line').filter({ hasText: 'Mate Compiler Tonic' })).toContainText(/2×.*\$9\.00/s);
  });

  test('worked example B', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    await amounts(page, [['SUBTOTAL_PAYLOAD', '$21.49'], ['Discount GITHUB_STUDENT', '−$3.22'], ['Pipeline Transit Fee', '$3.99'], ['SALES_TAX 8.625 %', '$1.58'], ['Courier tip 15 %', '$2.74'], ['EXEC_TOTAL', '$26.58']]);
  });

  test('worked example D', async ({ page, shop }) => {
    await shop.configure('quad-core-formaggi', { size: 'Small' });
    await shop.addToCart();
    await shop.import('Cold Brew Commit');
    await shop.openCheckout();
    await shop.choosePickup();
    await amounts(page, [['SUBTOTAL_PAYLOAD', '$18.74'], ['SALES_TAX 8.625 %', '$1.62'], ['EXEC_TOTAL', '$20.36']]);
    await expect(page.locator('.co-right')).not.toContainText(/Discount|Courier tip|Transit Fee/);
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-086 Courier tip', () => {
  test('four choices with their amount for worked example A', async ({ page, shop }) => {
    await shop.exampleA();
    await shop.openCheckout();
    const tips = page.getByRole('radiogroup', { name: 'Courier tip' }).getByRole('radio');
    await expect(tips).toHaveText([/0 %\s*\$0\.00/, /10 %\s*\$5\.55/, /15 %\s*\$8\.33/, /20 %\s*\$11\.10/]);
    await expect(tips.nth(2)).toBeChecked();
    for (const [index, total] of [[0, '$60.29'], [1, '$65.84'], [2, '$68.62'], [3, '$71.39']]) {
      await tips.nth(index).click();
      await expect(page.locator('.co-right .sum-total')).toContainText(total);
    }
  });

  test('is a percentage of the subtotal after discount', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    await expect(page.locator('.co-right')).toContainText(/Courier tip 15 %\s*\$2\.74/);
  });
});

const { test, expect } = require('../../support/test');

test.describe('US-128 Order summary and receipt link', () => {
  test('lines, amounts, payment and address', async ({ page, shop }) => {
    await shop.exampleB();
    const { token } = await shop.trackNewOrder();
    const cost = page.locator('details.cost');
    await expect(page.locator('.ord-line')).toHaveCount(2);
    await expect(page.locator('.ord-line').first()).toContainText(/1×\s*The Root Pizza/);
    await expect(cost).toContainText(/DEPLOYMENT_COST\s*\$26\.58/);
    await cost.locator('summary').click();
    for (const text of ['$21.49', 'GITHUB_STUDENT', '−$3.22', '$3.99', '$1.58', '$2.74', 'Visa •••• 4242', '500 Howard Street']) await expect(cost).toContainText(text);
    await page.getByRole('button', { name: 'View receipt' }).click();
    await expect(page).toHaveURL(new RegExp(`/p/order/${token}`));
  });
});

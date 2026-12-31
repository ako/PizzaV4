const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-081 Choose delivery or pickup', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`pickup looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.prototypeCart();
      await page.setViewportSize({ width, height });
      await shop.openCheckout();
      await shop.choosePickup();
      await expectLikePrototype(page, 'checkout-pickup', width);
    });
  }

  test('pickup has no address, fee and tip, and switching back loses nothing', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    const summary = page.locator('.co-right');
    await expect(page.getByRole('radio', { name: /DELIVERY/ })).toBeChecked();
    await expect(summary).toContainText(/EXEC_TOTAL\s*\$26\.58/);
    await shop.fillCheckout();
    await page.getByRole('radio', { name: /^20 %/ }).click();
    await expect(summary).toContainText(/Courier tip 20 %\s*\$3\.65/);
    await shop.choosePickup();
    await expect(summary).toContainText(/EXEC_TOTAL\s*\$19\.85/);
    await expect(page.getByLabel('ADDRESS_LINE_1')).toHaveCount(0);
    await expect(page.getByRole('radiogroup', { name: 'Courier tip' })).toHaveCount(0);
    await page.getByRole('radio', { name: /DELIVERY/ }).click();
    await expect(page.getByLabel('ADDRESS_LINE_1')).toHaveValue('500 Howard Street');
    await expect(page.getByLabel('ZIP_CODE')).toHaveValue('94105');
    await expect(page.getByRole('radio', { name: /^20 %/ })).toBeChecked();
  });
});

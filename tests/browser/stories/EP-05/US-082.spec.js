const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-082 Enter a delivery address (.env variables)', () => {
  for (const { width, height } of [desktop, tablet, phone]) {
    test(`the empty form looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.prototypeCart();
      await page.setViewportSize({ width, height });
      await shop.openCheckout();
      await expectLikePrototype(page, 'checkout-empty-form', width);
    });
  }

  test('prefills city and state, and limits the length', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    await expect(page.getByLabel('CITY')).toHaveValue('San Francisco');
    await expect(page.getByLabel('STATE')).toHaveValue('CA');
    for (const [label, length] of [['ADDRESS_LINE_1', 80], ['ADDRESS_LINE_2', 80], ['ZIP_CODE', 5], ['DELIVERY_NOTES', 140]]) {
      const field = page.getByLabel(label);
      await field.pressSequentially('9'.repeat(length + 3), { delay: 0 });
      expect((await field.inputValue()).length, label).toBe(length);
    }
  });

  test('a wrong address gives messages and no order', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    await shop.fillCheckout({ address: { line1: '   ', zip: '9410' } });
    await page.getByLabel('STATE').fill('C1');
    await shop.executeOrder.click();
    const main = page.getByRole('main');
    await expect(main).toContainText('ADDRESS_LINE_1 is required');
    await expect(main).toContainText(/ZIP_CODE must be 5 digits/i);
    await expect(main).toContainText(/STATE must be (a )?2(-| )letter/i);
    await expect(page).toHaveURL(/\/p\/checkout/);
    await expect(page.getByLabel('ADDRESS_LINE_1')).toBeFocused();
    await page.getByLabel('STATE').fill('ca');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('STATE')).toHaveValue('CA');
  });
});

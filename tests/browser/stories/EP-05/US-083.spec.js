const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-083 Delivery-zone check', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`outside the zone looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.prototypeCart();
      await page.setViewportSize({ width, height });
      await shop.openCheckout();
      await shop.fillCheckout({ address: { line1: '4120 Geary Boulevard', zip: '94121' } });
      await expectLikePrototype(page, 'checkout-outside-zone', width);
    });
  }

  test('names the zone, or offers pickup', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    const main = page.getByRole('main'), zip = page.getByLabel('ZIP_CODE');
    await zip.fill('94105');
    await expect(main).toContainText('Rincon Hill / Financial District · 2.8 mi');
    await zip.fill('94110');
    await expect(main).toContainText('Mission · 0.8 mi');
    await shop.fillCheckout({ address: { line1: '1 Test Street', zip: '94121' } });
    const error = page.getByRole('alert').filter({ hasText: '94121' });
    for (const served of ['94102', '94103', '94105', '94107', '94110', '94114', '94117', '94158']) await expect(error).toContainText(served);
    await shop.executeOrder.click();
    await shop.settled();
    await expect(page).toHaveURL(/\/p\/checkout/);
    await error.getByRole('button', { name: 'switch to pickup' }).click();
    await expect(page.getByRole('radio', { name: /PICKUP/ })).toBeChecked();
    await expect(error).toHaveCount(0);
  });
});

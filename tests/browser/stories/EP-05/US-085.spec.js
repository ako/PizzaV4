const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');
const { PROTOTYPE_DELIVERY } = require('../../support/shop');

test.describe('US-085 Contact details', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`the filled form looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.prototypeCart();
      await page.setViewportSize({ width, height });
      await shop.openCheckout();
      await shop.fillCheckout({ address: PROTOTYPE_DELIVERY });
      await expectLikePrototype(page, 'checkout-filled', width);
    });
  }

  test('are required, and the phone number is written one way', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCheckout();
    await shop.choosePickup();
    const main = page.getByRole('main'), phoneField = page.getByLabel('CONTACT_PHONE');
    await shop.executeOrder.click();
    for (const name of ['CONTACT_NAME', 'CONTACT_EMAIL', 'CONTACT_PHONE']) await expect(main).toContainText(`${name} is required`);
    for (const typed of ['415 555 0199', '+1 (415) 555-0199']) {
      await phoneField.fill(typed);
      await page.keyboard.press('Tab');
      await expect(phoneField).toHaveValue('(415) 555-0199');
    }
    await shop.fillCheckout({ address: null, contact: { name: 'Taylor Brooks', email: 'taylor@', phone: '555-01' } });
    await shop.executeOrder.click();
    await expect(page.locator('.field.invalid')).toHaveCount(2);
    await expect(page).toHaveURL(/\/p\/checkout/);
    await expect(main).toContainText('You can find this order later with the order number and this email.');
  });
});

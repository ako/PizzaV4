const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-044 Choose sauce and cheese (base_layer, cheese_driver)', () => {
  test('surcharges are added', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    await expect(page.getByRole('radiogroup', { name: 'sauce' }).getByRole('radio')).toHaveCount(6);
    await expect(page.getByRole('radiogroup', { name: 'cheese' }).getByRole('radio')).toHaveCount(4);
    await expect(page.getByRole('radio', { name: /san_marzano · included · default/ })).toBeChecked();
    const price = async (group, name, amount) => { await shop.pick(group, name); await expect(shop.priceBar).toContainText(amount); };
    await price('sauce', /^Black Truffle Cream/, '$16.99');
    await price('cheese', /^Buffalo Mozzarella/, '$18.99');
    await price('sauce', /^San Marzano/, '$16.99');
    await price('cheese', /^Vegan Cashew/, '$16.49');
    await price('cheese', /^No Cheese/, '$14.99');
  });

  test('a default never costs extra, and leaving it saves nothing', async ({ shop }) => {
    await shop.open('/p/configure/truffle-kernel', '.ctabar');
    await expect(shop.priceBar).toContainText('$20.49');
    await shop.pick('sauce', /^San Marzano/);
    await expect(shop.priceBar).toContainText('$20.49');
    await shop.open('/p/configure/inferno-payload', '.ctabar');
    await shop.pick('cheese', /^Fior di Latte/);
    await expect(shop.priceBar).toContainText('$18.49');
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-052 Price breakdown', () => {
  test('lists every part of the price', async ({ page, shop }) => {
    await shop.configure('boolean-pepperoni', { size: 'Large', crust: /^Cheese-Stuffed/, cheese: /^Buffalo/, extras: ['cherry_tomatoes', 'nduja'], remove: ['Dried Sicilian oregano'], quantity: 2 });
    const panel = page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'unit price' }) });
    for (const text of [/Large 14"\s*\$20\.49/, /Cheese-Stuffed v2\s*\+?\$2\.50/, /Buffalo Mozzarella\s*\+?\$2\.00/, /Cherry tomatoes\s*\+?\$2\.50/, /'Nduja\s*\+?\$3\.50/, /oregano.*\$0\.00/i, /Unit price\s*\$30\.99/]) await expect(panel).toContainText(text);
    await expect(shop.priceBar).toContainText('$61.98');
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-026 Ingredients shown as a code block', () => {
  test('shows the default recipe as code', async ({ shop }) => {
    await shop.open('/p/menu', 'article');
    const root = shop.card('The Root Pizza').locator('.code').first();
    for (const text of ['const pizza = {', "crust: 'Neapolitan Core'", "sauce: 'San Marzano Tomato'", "cheese: 'Fior di Latte Mozzarella'"]) await expect(root).toContainText(text);
    await expect(root).toContainText(/toppings: \[\s*'Fresh basil',\s*'Extra-virgin olive oil'\s*\]/i);
    const quad = shop.card('Quad-Core Formaggi').locator('.code').first();
    await expect(quad).toContainText('sauce: null');
    await expect(quad).toContainText(/Gorgonzola dolce.*Fontina.*Parmesan-style hard cheese.*Extra-virgin olive oil/is);
  });
});

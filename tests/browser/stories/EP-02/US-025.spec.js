const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-025 Category tabs and product cards', () => {
  for (const { width } of [desktop, tablet, phone]) {
    test(`pizzas look like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.open('/p/menu', 'article');
      await expectLikePrototype(page, 'menu-pizzas', width);
    });
  }

  for (const { width, height } of [desktop, phone]) {
    test(`sides look like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open('/p/menu/sides.yml', 'article');
      await expectLikePrototype(page, 'menu-sides', width);
    });
  }

  test('shows 12, 5, 5 and 3 products in four tabs', async ({ page, shop }) => {
    await shop.open('/p/menu', 'article');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build Your Instance');
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4);
    for (const [index, [file, count]] of [['pizzas.json', 12], ['sides.yml', 5], ['drinks.env', 5], ['desserts.md', 3]].entries()) {
      await expect(tabs.nth(index)).toContainText(file);
      await tabs.nth(index).click();
      await expect(page.locator('article')).toHaveCount(count);
      await expect(page.locator('article img')).toHaveCount(count);
    }
    expect(await page.locator('article img').evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0))).toBe(true);
  });

  test('cards show the price, path, badges and spice of the product', async ({ page, shop }) => {
    await shop.open('/p/menu', 'article');
    const expected = {
      'The Root Pizza': ['$14.99 · 12"', 'root-pizza.ts', '<Vegetarian />', '<Classic />'],
      'Calzone Container': ['$16.49 · 12"'],
      'Binary BBQ': ['$19.99 · 12"'],
      'Low-Mem Garden': ['<Vegan />'],
      'Boolean Pepperoni': ['<BestSeller />', 'HOTFIX_SPICY 1/3'],
      'Inferno Payload': ['HOTFIX_SPICY 3/3'],
    };
    for (const [name, texts] of Object.entries(expected)) for (const text of texts) await expect(shop.card(name)).toContainText(text);
    await shop.open('/p/menu/sides.yml', 'article');
    await expect(shop.card('Garlic Knot Loop')).toContainText('$6.50');
    await shop.open('/p/menu/drinks.env', 'article');
    await expect(shop.card('Mate Compiler Tonic')).toContainText('$4.50');
    await expect(shop.card('Mate Compiler Tonic')).toContainText('12 fl oz can');
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-033 Dietary quick filter', () => {
  const filter = async (page, shop, tab, name) => {
    await shop.open('/p/menu/' + tab, 'article');
    await page.getByRole('button', { name: 'Dietary filters' }).click();
    await page.getByRole('button', { name: `Show only ${name} items` }).click();
    await shop.settled();
  };

  test('vegetarian pizzas', async ({ page, shop }) => {
    await filter(page, shop, 'pizzas.json', 'vegetarian');
    await expect(page.locator('main article h3')).toHaveText(['The Root Pizza', 'Truffle Kernel', 'Quad-Core Formaggi', 'The Clean Code', 'Low-Mem Garden']);
  });

  test('vegan pizzas and drinks', async ({ page, shop }) => {
    await filter(page, shop, 'pizzas.json', 'vegan');
    await expect(page.locator('main article h3')).toHaveText(['Low-Mem Garden']);
    await page.getByRole('tab', { name: /drinks\.env/ }).click();
    await expect(page.locator('main article')).toHaveCount(5);
  });

  test('says when nothing matches and shows all again', async ({ page, shop }) => {
    await filter(page, shop, 'desserts.md', 'vegan');
    await expect(page.getByRole('main')).toContainText('No module in desserts.md matches these filters.');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(page.locator('main article')).toHaveCount(3);
  });
});

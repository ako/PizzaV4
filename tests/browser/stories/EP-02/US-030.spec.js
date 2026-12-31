const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-030 Allergen and nutrition info for pizzas', () => {
  const open = async (page, shop, name) => {
    await shop.open('/p/menu', 'article');
    await shop.card(name).getByRole('button', { name: /^Details/ }).click();
    await expect(page.getByRole('dialog')).toContainText(name);
    await shop.settled();
    return page.getByRole('dialog');
  };

  test('shows allergens, diet and calories of the default build', async ({ page, shop }) => {
    const info = await open(page, shop, 'Binary BBQ');
    for (const text of ['Cereals containing gluten', 'Milk', 'Mustard', 'Not vegetarian', '1,020–1,990 kcal (whole pizza, by size)', 'const pizza', 'Default build. Changes in the configurator update allergens.', 'Gluten-Free Fork']) await expect(info).toContainText(text);
    await expect(info).not.toContainText(/allergen-free/i);
    await info.getByRole('link', { name: /Configure this module/ }).click();
    await expect(page).toHaveURL(/\/p\/configure\/binary-bbq/);
  });

  test('knows the vegan pizza', async ({ page, shop }) => {
    const info = await open(page, shop, 'Low-Mem Garden');
    for (const text of ['Cereals containing gluten', 'Tree nuts', '<Vegan />']) await expect(info).toContainText(text);
  });
});

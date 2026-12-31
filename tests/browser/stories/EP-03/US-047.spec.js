const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

const panel = (page) => page.locator('.panel').filter({ has: page.getByRole('heading', { name: 'allergens' }) });

test.describe('US-047 Live allergens and diet flags', () => {
  test('a vegan pizza stays vegan only with vegan choices', async ({ page, shop }) => {
    await shop.open('/p/configure/low-mem-garden', '.ctabar');
    await expect(panel(page)).toContainText('Cereals containing gluten, Tree nuts');
    await expect(panel(page)).toContainText('✓ Vegan');
    await shop.pick('crust', /^Cheese-Stuffed/);
    await expect(panel(page)).toContainText('Milk');
    await expect(panel(page)).toContainText('✓ Vegetarian');
    await expect(panel(page)).toContainText('✗ Vegan');
    await shop.pick('Size', /^SMALL/);
    await shop.pick('crust', /^Gluten-Free/);
    await expect(panel(page)).not.toContainText(/gluten,|Milk/);
    await expect(panel(page)).toContainText('Tree nuts');
    await expect(panel(page)).toContainText('✓ Vegan');
    await expect(shop.priceBar).toContainText('$16.49');
  });

  test('flags and allergens follow extras and cheese', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    await expect(panel(page)).toContainText('✓ Vegetarian');
    await shop.choose({ extras: ['spicy_pepperoni'] });
    await expect(panel(page)).toContainText('✗ Vegetarian');
    await shop.choose({ extras: ['spicy_pepperoni'], cheese: /^No Cheese/ });
    await expect(panel(page)).toContainText('✓ Vegan');
    await expect(panel(page)).not.toContainText('Milk');
  });

  test('an allergen stays while something contains it', async ({ page, shop }) => {
    await shop.configure('binary-bbq', { sauce: /^San Marzano/ });
    await expect(panel(page)).toContainText('Mustard');
    await expect(page.getByRole('main')).toContainText('Cross-contact possible, see allergen notice on the menu.');
    await shop.open('/p/configure/hawaiian-legacy-fix', '.ctabar');
    await expect(page.getByRole('main')).toContainText('HOTFIX_SPICY 1/3');
  });
});

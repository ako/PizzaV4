const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-045 Add extra toppings (inject dependencies)', () => {
  test('25 extras, at most five of them', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    const extras = page.getByRole('main').getByRole('checkbox');
    await expect(extras).toHaveCount(25);
    await expect(page.getByRole('main')).toContainText('0 / 5 dependencies');
    await expect(page.getByRole('main')).toContainText('Standard $2.00 · Premium $3.00');
    await shop.choose({ extras: ['extra_cheese', 'fresh_basil', 'mushrooms', 'red_onion', 'olives'] });
    await expect(page.getByText('Maximum of 5 extra toppings reached.')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /^pineapple/ })).toBeDisabled();
    await shop.choose({ extras: ['olives'] });
    await expect(page.getByRole('checkbox', { name: /^pineapple/ })).toBeEnabled();
    await expect(page.getByRole('main')).toContainText('4 / 5 dependencies');
  });

  test('worked example C costs $30.99', async ({ shop }) => {
    await shop.configure('boolean-pepperoni', { size: 'Large', crust: /^Cheese-Stuffed/, cheese: /^Buffalo/, extras: ['cherry_tomatoes', 'nduja'], remove: ['Dried Sicilian oregano'] });
    await expect(shop.priceBar).toContainText('$30.99');
  });

  test('extra portion of what is already on it, and price by size', async ({ shop }) => {
    await shop.configure('boolean-pepperoni', { extras: ['spicy_pepperoni'] });
    await expect(shop.priceBar).toContainText('$19.99');
    await shop.configure('inferno-payload', { size: 'Large', extras: ['cherry_tomatoes'] });
    await expect(shop.priceBar).toContainText('$25.00');
  });

  test('a calzone takes three', async ({ page, shop }) => {
    await shop.configure('calzone-container', { extras: ['extra_cheese', 'fresh_basil', 'mushrooms'] });
    await expect(page.getByRole('main')).toContainText('3 / 3 dependencies');
    await expect(page.getByRole('checkbox', { name: /^red_onion/ })).toBeDisabled();
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-029 Item info for sides, drinks and desserts', () => {
  const open = async (page, shop, tab, name) => {
    await shop.open('/p/menu/' + tab, 'article');
    await shop.card(name).getByRole('button', { name: new RegExp('^Details.*' + name) }).click();
    const info = page.getByRole('dialog');
    await expect(info).toContainText(name);
    await shop.settled();
    return info;
  };

  for (const { width } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await open(page, shop, 'sides.yml', 'Garlic Knot Loop');
      await expectLikePrototype(page, 'item-info', width);
    });
  }

  test('shows everything about a side', async ({ page, shop }) => {
    const info = await open(page, shop, 'sides.yml', 'Hot Wings Webhook');
    for (const text of ['Chicken wings, Calabrian chili glaze', 'hot-wings-webhook', '8 wings + blue cheese dip + celery', '$11.95', '760 kcal', 'Milk', 'Eggs', 'Celery']) await expect(info).toContainText(text);
  });

  test('adds a quantity from 1 to 10', async ({ page, shop }) => {
    const info = await open(page, shop, 'drinks.env', 'Mate Compiler Tonic');
    await expect(info).toContainText('150 mg');
    await expect(info).toContainText('<Vegan />');
    const less = info.getByRole('button', { name: 'Decrease quantity' }), more = info.getByRole('button', { name: 'Increase quantity' });
    await expect(less).toBeDisabled();
    for (let i = 1; i < 10; i += 1) { await more.click(); await shop.settled(); }
    await expect(more).toBeDisabled();
    for (let i = 10; i > 2; i -= 1) { await less.click(); await shop.settled(); }
    await info.getByRole('button', { name: 'Add to cart' }).click();
    await expect(info).toBeHidden();
    await shop.expectCount(2);
    await shop.openCart();
    await expect(shop.line('Mate Compiler Tonic')).toContainText('$9.00');
  });

  test('closes with Escape and gives the focus back', async ({ page, shop }) => {
    const info = await open(page, shop, 'sides.yml', 'Hot Wings Webhook');
    await page.keyboard.press('Escape');
    await expect(info).toBeHidden();
    await expect(shop.card('Hot Wings Webhook').getByRole('button', { name: /^Details/ })).toBeFocused();
  });

  test('a sold-out item cannot be added', async ({ page, shop }) => {
    const info = await open(page, shop, 'desserts.md', 'Tiramisu Stack');
    await expect(info).toContainText('404: OUT_OF_STOCK');
    await expect(info.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  });
});

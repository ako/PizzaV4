const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-042 Choose the size (scale_factor)', () => {
  test('the price of pizza and extras follows the size', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    await expect(page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio')).toHaveText([/SMALL\s*10" · 6 slices · \$11\.99/, /MEDIUM\s*12" · 8 slices · \$14\.99/, /LARGE\s*14" · 8 slices · \$17\.99/]);
    await shop.choose({ extras: ['extra_cheese'] });
    await expect(shop.priceBar).toContainText('$16.99');
    await shop.pick('Size', /^LARGE/);
    await expect(shop.priceBar).toContainText('$20.49');
    await shop.pick('Size', /^SMALL/);
    await expect(shop.priceBar).toContainText('$13.49');
  });

  for (const [crust, from, price, to, after] of [[/^Cheese-Stuffed v2/, 'Medium', '$17.49', 'SMALL', '$11.99'], [/^Gluten-Free Fork/, 'Small', '$14.99', 'LARGE', '$17.99']]) {
    test(`${crust.source.slice(1)} is not made in ${to}: the crust is reset with a notice`, async ({ page, shop }) => {
      await shop.configure('root-pizza', { size: from, crust });
      await expect(shop.priceBar).toContainText(price);
      await shop.pick('Size', new RegExp('^' + to));
      await expect(page.getByRole('radio', { name: /^Neapolitan Core/ })).toBeChecked();
      await expect(page.getByRole('status').filter({ hasText: 'core_kernel reset to neapolitan_core' })).toBeVisible();
      await expect(shop.priceBar).toContainText(after);
    });
  }

  test('the calzone has one size', async ({ page, shop }) => {
    await shop.open('/p/configure/calzone-container', '.ctabar');
    await expect(page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio')).toHaveText([/MEDIUM\s*12" · 1 piece · \$16\.49/]);
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-043 Choose the crust (core_kernel)', () => {
  test('lists five crusts with their surcharge and availability', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    const crusts = page.getByRole('radiogroup', { name: 'crust' }).getByRole('radio');
    await expect(crusts).toHaveText([/neapolitan_core · included/, /thin_client · included/, /sourdough_build · \+\$1\.50/, /cheese_stuffed_v2 · \+\$2\.50/, /gluten_free_fork · Small 10" only/]);
    await expect(crusts.nth(4)).toBeDisabled();
    await shop.pick('crust', /^Sourdough Build/);
    await expect(shop.priceBar).toContainText('$16.49');
    await expect(page.getByRole('radiogroup', { name: 'crust' }).locator('[aria-checked=true]')).toHaveCount(1);
    await shop.pick('Size', /^SMALL/);
    await expect(crusts.nth(3)).toBeDisabled();
    await expect(crusts.nth(4)).toBeEnabled();
  });

  test('the crust of a calzone is fixed', async ({ page, shop }) => {
    await shop.open('/p/configure/calzone-container', '.ctabar');
    await expect(page.getByRole('main')).toContainText('Crust is fixed for this module: Neapolitan Core');
    await expect(page.getByRole('radiogroup', { name: 'crust' }).getByRole('radio')).toHaveCount(0);
  });
});

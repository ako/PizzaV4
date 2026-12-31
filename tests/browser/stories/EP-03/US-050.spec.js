const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-050 Edit a cart line in the configurator', () => {
  test('changes the line in its place', async ({ page, shop }) => {
    await shop.configure('root-pizza', { size: 'Large', extras: ['mushrooms'], remove: ['Fresh basil'], quantity: 2 });
    await shop.addToCart();
    await shop.openCart();
    await shop.line('The Root Pizza').getByRole('link', { name: 'Edit The Root Pizza' }).click();
    await page.locator('.ctabar').waitFor();
    await expect(page.getByRole('radio', { name: /^LARGE/ })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: /^mushrooms/ })).toBeChecked();
    await expect(page.locator('.ing.removed')).toContainText('Fresh basil');
    await expect(shop.priceBar).toContainText('Commit to manifest');
    await shop.choose({ size: 'Small' });
    await page.getByRole('button', { name: 'Update this line in the cart' }).click();
    await page.locator('.ctabar').waitFor({ state: 'detached' });
    if (!await shop.cart.isVisible()) await shop.openCart();
    await expect(shop.cart.getByRole('listitem')).toHaveCount(1);
    await expect(shop.cart).toContainText('$26.98');
  });

  test('merges with an equal line, and leaves the line alone without a commit', async ({ page, shop }) => {
    await shop.configure('root-pizza', { size: 'Large' });
    await shop.addToCart();
    await shop.import('The Root Pizza');
    const edit = async () => {
      await shop.openCart();
      await shop.cart.getByRole('listitem').nth(0).getByRole('link', { name: /^Edit/ }).click();
      await page.locator('.ctabar').waitFor();
      await shop.choose({ size: 'Medium' });
    };
    await edit();
    await page.goBack();
    await shop.settled();
    await shop.expectCount(2);
    if (await shop.cart.isVisible()) await page.keyboard.press('Escape');
    await edit();
    await page.getByRole('button', { name: 'Update this line in the cart' }).click();
    await page.locator('.ctabar').waitFor({ state: 'detached' });
    if (!await shop.cart.isVisible()) await shop.openCart();
    await expect(shop.cart.getByRole('listitem')).toHaveCount(1);
    await expect(shop.cart).toContainText('$29.98');
  });
});

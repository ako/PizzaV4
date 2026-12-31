const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-049 Set quantity and add to cart (Build & Deploy)', () => {
  test('adds the configuration, merges equal ones and keeps others apart', async ({ page, shop }) => {
    await shop.open('/p/menu/pizzas.json', 'article');
    await shop.card('Inferno Payload').getByRole('link', { name: /Configure/ }).click();
    await page.locator('.ctabar').waitFor();
    await shop.choose({ size: 'Large', extras: ['cherry_tomatoes'], quantity: 2 });
    await expect(shop.priceBar).toContainText('$50.00');
    await shop.addToCart();
    await expect(page).toHaveURL(/\/p\/menu/);
    await shop.expectToast('Inferno Payload (Large 14") added to the manifest.');
    await shop.configure('inferno-payload', { size: 'Large', extras: ['cherry_tomatoes'] });
    await shop.addToCart();
    await shop.configure('inferno-payload', { size: 'Large', extras: ['cherry_tomatoes'], remove: ['Crushed red pepper'] });
    await shop.addToCart();
    await shop.expectCount(4);
    await shop.openCart();
    await expect(shop.cart.getByRole('listitem')).toHaveCount(2);
  });

  test('takes 1 to 10, and at most 10 on a line', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    await expect(page.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    await shop.choose({ quantity: 10 });
    await expect(page.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
    await shop.addToCart();
    await shop.configure('root-pizza');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await shop.expectToast(/max(imum)? 10/i);
    await shop.expectCount(10);
  });
});

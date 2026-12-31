const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-065 Clear the cart (rm -rf)', () => {
  test('asks first', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.openCart();
    const question = page.getByRole('alertdialog', { name: /rm -rf/ });
    await shop.cart.getByRole('button', { name: 'Empty the cart' }).click();
    await expect(question).toContainText('This removes all 2 items and the coupon from your cart.');
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(question).toBeHidden();
    await shop.expectCount(2);
    await shop.cart.getByRole('button', { name: 'Empty the cart' }).click();
    await question.getByRole('button', { name: 'Empty the cart' }).click();
    await expect(shop.cart).toContainText('MANIFEST.LOCK is empty');
    await shop.expectCount(0);
  });
});

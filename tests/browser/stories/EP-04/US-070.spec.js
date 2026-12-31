const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-070 Delivery minimum and free-delivery hints', () => {
  test('the hint follows the subtotal', async ({ shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCart();
    await expect(shop.cart).toContainText('Delivery minimum is $15.00. Add $0.01 more, or choose pickup at checkout.');
    await expect(shop.cart.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('href', /checkout/);
    await shop.import('Garlic Knot Loop');
    await shop.openCart();
    await expect(shop.cart).toContainText('Add $18.51 more for FREE_DISPATCH (free delivery from $40.00).');
    for (let i = 0; i < 2; i += 1) { await shop.line('The Root Pizza').getByRole('button', { name: 'Increase quantity' }).click(); await shop.settled(); }
    await shop.applyCoupon('GITHUB_STUDENT');
    await expect(shop.cart).toContainText('FREE_DISPATCH unlocked: delivery is free for this order.');
  });
});

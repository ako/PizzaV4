const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-063 Change the quantity of a line', () => {
  test('one more changes line and totals; one is the least and ten the most', async ({ shop }) => {
    await shop.import('Mate Compiler Tonic', 2);
    await shop.openCart();
    const line = shop.line('Mate Compiler Tonic'), less = line.getByRole('button', { name: 'Decrease quantity' }), more = line.getByRole('button', { name: 'Increase quantity' });
    await more.click();
    await expect(line.locator('.price')).toHaveText('$13.50');
    await expect(shop.cart).toContainText(/Dependencies Subtotal\s*\$13\.50/);
    for (const count of [2, 1]) { await less.click(); await expect(line.locator('.val')).toHaveText(String(count)); }
    await expect(less).toBeDisabled();
    for (let count = 2; count <= 10; count += 1) { await more.click(); await expect(line.locator('.val')).toHaveText(String(count)); }
    await expect(more).toBeDisabled();
    await expect(more).toHaveAttribute('title', 'Maximum 10 per item.');
  });

  test('a cart holds thirty items', async ({ shop }) => {
    test.setTimeout(120_000);
    for (const key of ['root-pizza', 'binary-bbq', 'sql-supreme']) {
      await shop.configure(key, { quantity: key === 'sql-supreme' ? 9 : 10 });
      await shop.addToCart();
    }
    await shop.import('Cola Cache');
    await shop.expectCount(30);
    await shop.card('Cola Cache').getByRole('button', { name: /^Add/ }).click();
    await shop.expectToast('Maximum 30 items per order.');
    await shop.openCart();
    await shop.line('Cola Cache').getByRole('button', { name: 'Increase quantity' }).click();
    await shop.settled();
    await shop.expectCount(30);
  });

  test('a coupon follows the subtotal', async ({ shop }) => {
    await shop.import('The Root Pizza', 2);
    await shop.openCart();
    await shop.applyCoupon('GITHUB_STUDENT');
    await expect(shop.cart).toContainText('−$4.50');
    await shop.line('The Root Pizza').getByRole('button', { name: 'Decrease quantity' }).click();
    await expect(shop.cart).toContainText('Add $5.01 more to use GITHUB_STUDENT');
    await expect(shop.cart).not.toContainText('−$4.50');
  });
});

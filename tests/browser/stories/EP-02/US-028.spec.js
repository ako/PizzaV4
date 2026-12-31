const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-028 Quick add (+ import)', () => {
  test('adds the default configuration once and then counts up to ten', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.expectToast('The Root Pizza (Medium 12") added to the manifest.');
    await shop.import('The Root Pizza', 9);
    await shop.expectCount(10);
    await shop.card('The Root Pizza').getByRole('button', { name: /^Add The Root Pizza/ }).click();
    await shop.expectToast(/max(imum)? 10/i);
    await shop.expectCount(10);
    await shop.openCart();
    await expect(shop.cart.getByRole('listitem')).toHaveCount(1);
    await expect(shop.line('The Root Pizza')).toContainText('$14.99/unit');
  });

  test('adds a drink', async ({ shop }) => {
    await shop.import('Cola Cache');
    await shop.openCart();
    await expect(shop.line('Cola Cache')).toContainText('$2.75');
  });

  test('leaves out what is unavailable today and says so', async ({ shop }) => {
    await shop.import('Inferno Payload');
    await shop.expectToast('Without fresh jalapeños: unavailable today.');
    await shop.openCart();
    await expect(shop.line('Inferno Payload')).toContainText('$18.49');
    await expect(shop.line('Inferno Payload')).toContainText(/. Fresh jalapeños/);
  });

  test('does not add a sold-out product', async ({ page, shop }) => {
    await shop.open('/p/menu/desserts.md', 'article');
    await expect(shop.card('Tiramisu Stack').getByRole('button', { name: /sold out/ })).toBeDisabled();
  });
});

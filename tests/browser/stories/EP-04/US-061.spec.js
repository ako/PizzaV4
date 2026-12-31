const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-061 Review the cart (MANIFEST.LOCK)', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.exampleB();
      await page.setViewportSize({ width, height });
      await shop.openCart();
      await expectLikePrototype(page, 'cart', width);
    });
  }

  test('lists the lines of worked example A', async ({ page, shop }) => {
    await shop.exampleA();
    await shop.openCart();
    expect((await shop.cart.boundingBox()).width).toBe(480);
    await expect(shop.cart).toContainText('4 DEPENDENCIES INSTALLED');
    for (const [name, total] of [['Inferno Payload', '$22.50'], ['Binary BBQ', '$24.00'], ['Mate Compiler Tonic', '$9.00']]) await expect(shop.line(name).locator('.price')).toHaveText(total);
    await expect(shop.cart).toContainText(/Dependencies Subtotal\s*\$55\.50/);
    await expect(shop.line('Mate Compiler Tonic').getByRole('link', { name: /Edit/ })).toHaveCount(0);
    await page.setViewportSize(phone);
    expect((await shop.cart.boundingBox()).width).toBe(phone.width);
  });

  test('says what differs from the default pizza', async ({ shop }) => {
    await shop.configure('inferno-payload', { size: 'Large', crust: /^Sourdough/, extras: ['cherry_tomatoes'], remove: ['Crushed red pepper'] });
    await shop.addToCart();
    await shop.openCart();
    const line = shop.line('Inferno Payload');
    for (const text of ['Large 14"', 'Sourdough Build', '+ Cherry tomatoes', '− Crushed red pepper', '− Fresh jalapeños']) await expect(line).toContainText(text);
  });

  test('closes with its button, Escape and a click next to it', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCart();
    await page.getByRole('button', { name: 'Close cart' }).click();
    await expect(shop.cart).toBeHidden();
    await shop.openCart();
    await page.keyboard.press('Escape');
    await expect(shop.cart).toBeHidden();
    await expect(shop.cartButton).toBeFocused();
    await shop.openCart();
    await page.mouse.click(100, 500);
    await expect(shop.cart).toBeHidden();
    await expect(page.locator('article')).toHaveCount(1);
  });
});

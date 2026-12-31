const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-001 Customer header and main navigation', () => {
  test('shows logo, four navigation items, search and cart, and no account button', async ({ page, shop }) => {
    await shop.open('/p/menu');
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: 'Git Pizza MxDev home' })).toBeVisible();
    await expect(header.getByRole('navigation').getByRole('link')).toHaveText(['./main.js', './menu.ts', './checkout.yml', './track.log']);
    await expect(header.getByPlaceholder("grep --pizza '...'")).toBeVisible();
    await shop.expectCount(0);
    await expect(header.getByText(/account|sign in|log in|profile/i)).toHaveCount(0);
  });

  test('marks the page the visitor is on', async ({ page, shop }) => {
    await shop.open('/p/menu');
    await expect(page.getByRole('link', { name: './menu.ts' })).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('header [aria-current=page]')).toHaveCount(1);
  });

  test('counts the items, and opens the checkout only with a filled cart', async ({ page, shop }) => {
    await shop.open('/p/menu');
    const checkout = page.getByRole('banner').getByRole('link', { name: './checkout.yml' });
    await expect(checkout).toHaveAttribute('aria-disabled', 'true');
    await expect(checkout).toHaveAttribute('title', /manifest is empty/i);
    await shop.import('Inferno Payload');
    await shop.import('Mate Compiler Tonic', 2);
    await shop.expectCount(3);
    await checkout.click();
    await expect(page).toHaveURL(/\/p\/checkout/);
  });

  test('searches from the header, and opens the cart as a drawer', async ({ page, shop }) => {
    await shop.open('/');
    await page.getByRole('banner').getByRole('textbox').fill('truffle');
    await page.keyboard.press('Enter');
    await expect(shop.card('Truffle Kernel')).toBeVisible();
    await shop.openCart();
    expect((await shop.cart.boundingBox()).width).toBe(480);
  });
});

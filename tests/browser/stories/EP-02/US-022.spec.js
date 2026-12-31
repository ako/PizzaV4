const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-022 Featured modules carousel', () => {
  test('shows the six featured modules in menu order and moves with the arrows', async ({ page, shop }) => {
    await shop.open('/', 'article');
    const carousel = page.getByRole('region', { name: 'Featured modules carousel' });
    await expect(carousel.getByRole('heading')).toHaveText(['The Root Pizza', 'Boolean Pepperoni', 'SQL Supreme', 'Binary BBQ', 'Inferno Payload', 'Low-Mem Garden']);
    const root = shop.card('The Root Pizza');
    await expect(root).toContainText('v1.0-LTS');
    await expect(root).toContainText('Margherita');
    await expect(root).toContainText('$14.99 · 12"');
    await expect(root.getByRole('link', { name: 'Configure The Root Pizza' })).toHaveAttribute('href', '/p/configure/root-pizza');
    const previous = page.getByRole('button', { name: 'Previous modules' }), next = page.getByRole('button', { name: 'Next modules' });
    await expect(previous).toBeDisabled();
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(previous).toBeEnabled();
    for (let step = 0; step < 5 && await next.isEnabled(); step += 1) await page.keyboard.press('Enter');
    await expect(shop.card('Low-Mem Garden')).toBeInViewport();
    await root.getByRole('button', { name: /Add The Root Pizza/ }).dispatchEvent('click');
    await shop.expectCount(1);
  });
});

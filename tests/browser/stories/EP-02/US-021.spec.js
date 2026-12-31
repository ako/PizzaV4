const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-021 Home hero and terminal intro', () => {
  for (const { width } of [desktop, tablet, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await shop.open('/', '.kpis');
      await expectLikePrototype(page, 'home', width);
    });
  }

  test('introduces the shop without an account and opens the menu', async ({ page, shop }) => {
    await shop.open('/');
    const hero = page.getByRole('region', { name: 'Architect Your Perfect Crust' });
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Architect Your Perfect Crust');
    await expect(hero.locator('.term')).toContainText(/ready/i);
    await expect(hero.getByText(/log in|sign in|account|99\.9|12k\+/i)).toHaveCount(0);
    await hero.getByRole('link', { name: 'Open the menu' }).click();
    await expect(page.getByRole('tab', { name: /pizzas\.json/ })).toHaveAttribute('aria-selected', 'true');
  });
});

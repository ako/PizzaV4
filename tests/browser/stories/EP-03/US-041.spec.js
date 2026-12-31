const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-041 Open the configurator with the default configuration', () => {
  for (const { width } of [desktop, tablet, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height: 900 });
      await shop.open('/p/configure/inferno-payload', '.ctabar');
      await expectLikePrototype(page, 'configurator', width);
    });
  }

  test('opens from the menu with the default choices', async ({ page, shop }) => {
    await shop.open('/p/menu', 'article');
    await shop.card('Inferno Payload').getByRole('link', { name: 'Configure Inferno Payload' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inferno Payload');
    const main = page.getByRole('main');
    for (const text of ['./pizzas/inferno-payload.ts', 'v2.4', 'Diavola', 'Spianata calabrese', 'Calabrian chili oil', 'Crushed red pepper']) await expect(main).toContainText(text);
    for (const name of [/^MEDIUM/, /^Neapolitan Core/, /^San Marzano Tomato/, /^Buffalo Mozzarella/]) await expect(main.getByRole('radio', { name })).toBeChecked();
    await expect(shop.priceBar).toContainText('$18.49');
  });

  test('an unknown module is not found', async ({ page, shop }) => {
    await page.goto('/p/configure/no-such-pizza');
    await expect(page.getByText('ERROR 404')).toBeVisible();
  });
});

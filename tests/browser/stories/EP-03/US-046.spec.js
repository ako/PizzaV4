const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-046 Remove default ingredients (unlink)', () => {
  test('removes and links an ingredient again; the signature ingredient stays', async ({ page, shop }) => {
    await shop.open('/p/configure/inferno-payload', '.ctabar');
    await expect(page.getByRole('button', { name: /^Remove Spianata/ })).toHaveCount(0);
    await expect(page.locator('[title="Signature ingredient, cannot be removed"]')).toHaveCount(1);
    await shop.choose({ remove: ['Calabrian chili oil'] });
    const row = page.locator('.ing').filter({ hasText: 'Calabrian chili oil' });
    await expect(row).toHaveClass(/removed/);
    await expect(row.locator('.nm')).toHaveCSS('text-decoration-line', 'line-through');
    await expect(shop.priceBar).toContainText('$18.49');
    await row.getByRole('button').click();
    await expect(row).not.toHaveClass(/removed/);
  });

  test('all of SQL Supreme can go, of Quad-Core Formaggi only the oil', async ({ page, shop }) => {
    await shop.open('/p/configure/sql-supreme', '.ctabar');
    for (let left = 6; left > 0; left -= 1) {
      await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(left);
      await page.getByRole('button', { name: /^Remove / }).first().click();
      await shop.settled();
    }
    await expect(page.locator('.ing.removed')).toHaveCount(6);
    await shop.open('/p/configure/quad-core-formaggi', '.ctabar');
    await expect(page.getByRole('button', { name: /^Remove / })).toHaveAccessibleName('Remove Extra-virgin olive oil');
  });
});

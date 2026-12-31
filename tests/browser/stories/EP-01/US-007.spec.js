const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-007 Storefront footer', () => {
  test('shows store, version and working links only', async ({ page, shop }) => {
    await shop.open('/p/menu');
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText(`© ${new Date().getFullYear()} Git Pizza MxDev — Mission Kitchen · 2140 Folsom Street, San Francisco, CA 94110 · (415) 555-0142`);
    await expect(footer).toContainText('./git-pizza-mxdev --version 1.0.0');
    await expect(footer.getByRole('link')).toHaveText(['menu.ts', 'track.log', 'allergens.md']);
    await footer.getByRole('link', { name: 'allergens.md' }).click();
    const notice = page.getByRole('alertdialog');
    await expect(notice).toContainText('Cross-contact is possible');
    await page.keyboard.press('Escape');
    await expect(notice).toBeHidden();
    await footer.getByRole('link', { name: 'track.log' }).click();
    await expect(page).toHaveURL(/\/p\/lookup/);
  });
});

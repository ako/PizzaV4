const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-027 Menu search (grep)', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`no results looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open('/p/search/anchovies', '.menu-empty');
      await expectLikePrototype(page, 'menu-no-results', width);
    });
  }

  const search = async (page, shop, text) => {
    await shop.open('/p/menu', 'article');
    await page.getByRole('textbox', { name: 'Search the menu by name, dish or ingredient' }).fill(text);
    await page.waitForTimeout(700);
    await shop.settled();
  };
  const names = (page) => page.locator('main article h3').allInnerTexts();

  for (const [text, found] of Object.entries({
    jalap: ['Inferno Payload', 'Hawaiian Legacy Fix', 'Jalapeño Patch Dip'],
    MARGHERITA: ['The Root Pizza'],
    basil: ['The Root Pizza', 'Binary BBQ', 'The Clean Code', 'Calzone Container'],
    tiramisu: ['Tiramisu Stack'],
  })) {
  test(`"${text}" finds ${found.length}`, async ({ page, shop }) => {
      await search(page, shop, text);
      await expect.poll(async () => (await names(page)).sort()).toEqual([...found].sort());
      await expect(page.getByRole('main')).toContainText(String(found.length));
    });
  }

  test('without a result it offers to clear the search', async ({ page, shop }) => {
    await search(page, shop, 'xyz');
    await expect(page.getByRole('main')).toContainText("grep: no matches for 'xyz'");
    await page.getByRole('button', { name: /Clear search/i }).click();
    await expect(page.getByRole('tab')).toHaveCount(4);
    await expect(page.locator('article')).toHaveCount(12);
  });

  test('needs two characters', async ({ page, shop }) => {
    await search(page, shop, 'j');
    await expect(page.getByText('Type at least 2 characters to search.')).toBeVisible();
    await expect(page.locator('article')).toHaveCount(12);
  });
});

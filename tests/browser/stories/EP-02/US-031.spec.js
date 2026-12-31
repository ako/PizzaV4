const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-031 Sold-out products', () => {
  test('stay in their place, dimmed and disabled', async ({ page, shop }) => {
    await shop.open('/p/menu/desserts.md', 'article');
    const card = page.locator('article').first();
    await expect(card).toContainText('Tiramisu Stack');
    await expect(card).toContainText('404: OUT_OF_STOCK');
    await expect(card.getByRole('button', { name: /sold out/ })).toBeDisabled();
    expect(await card.locator('img').evaluate((image) => { let o = 1; for (let e = image; e && e.tagName !== 'ARTICLE'; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o < 1 || getComputedStyle(image).filter !== 'none'; })).toBe(true);
  });

  test('pizzas with a removable ingredient out of stock can still be ordered', async ({ shop }) => {
    await shop.open('/p/menu', 'article');
    for (const name of ['Inferno Payload', 'Hawaiian Legacy Fix']) await expect(shop.card(name).getByRole('button', { name: new RegExp('^Add ' + name) })).toBeEnabled();
  });
});

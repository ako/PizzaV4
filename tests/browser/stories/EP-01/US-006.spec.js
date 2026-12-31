const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

const titles = {
  '/': 'Git Pizza MxDev — Architect Your Perfect Crust',
  '/p/menu': 'Menu — Git Pizza MxDev',
  '/p/configure/root-pizza': 'Pizza configurator — Git Pizza MxDev',
  '/p/lookup': 'Find my order — Git Pizza MxDev',
  '/p/not-found': 'Page not found — Git Pizza MxDev',
};
const forbidden = /PIZZA_OS|Pizza MxDev Logo/;

test.describe('US-006 Official brand and logo only', () => {
  for (const [address, title] of Object.entries(titles)) {
    test('title, logo and texts of ' + address, async ({ page, shop }) => {
      await shop.open(address);
      await expect(page).toHaveTitle(title);
      expect(await page.locator('body').innerText()).not.toMatch(forbidden);
      const logos = await page.locator('img[src*=logo]').evaluateAll((images) => images.map((image) => image.getAttribute('src')));
      for (const logo of logos) expect(logo).toMatch(/logo-(horizontal|mark|stacked)\.svg/);
      expect(await page.locator('link[rel~=icon]').first().getAttribute('href')).toContain('favicon.svg');
    });
  }

  test('horizontal logo on a desktop, mark on a phone', async ({ page, shop }) => {
    await shop.open('/p/menu');
    const visible = () => page.locator('header img').evaluateAll((images) => images.filter((i) => i.offsetParent).map((i) => i.getAttribute('src').split('/').pop().split('?')[0]));
    expect(await visible()).toEqual(['logo-horizontal.svg']);
    await page.setViewportSize(phone);
    expect(await visible()).toEqual(['logo-mark.svg']);
  });
});

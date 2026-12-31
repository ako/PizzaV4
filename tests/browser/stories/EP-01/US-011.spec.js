const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-011 Responsive layout switch', () => {
  test('no page scrolls sideways at any width', async ({ page, shop }) => {
    for (const address of ['/', '/p/menu', '/p/configure/binary-bbq', '/p/lookup', '/p/not-found']) {
      await shop.open(address);
      for (const width of [320, 390, 767, 768, 1024, 1199, 1200, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(80);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${address} at ${width} px`).toBeLessThanOrEqual(width);
      }
    }
  });

  test('keeps what was typed when the width changes', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCheckout();
    await page.getByLabel('CONTACT_NAME').first().fill('Taylor Brooks');
    await page.setViewportSize(phone);
    await expect(page.getByLabel('CONTACT_NAME').first()).toHaveValue('Taylor Brooks');
    await page.setViewportSize(tablet);
    await expect(page.getByLabel('CONTACT_NAME').first()).toHaveValue('Taylor Brooks');
  });

  test('controls on a phone are at least 44 pixels high', async ({ page, shop }) => {
    await page.setViewportSize(phone);
    for (const address of ['/', '/p/menu', '/p/configure/root-pizza', '/p/lookup']) {
      await shop.open(address);
      const small = await page.locator('main button:visible, main a.btn:visible, .bottom-nav a:visible, header button:visible').evaluateAll((controls) => controls
        .filter((control) => { const box = control.getBoundingClientRect(); return box.width > 1 && (box.height < 43.5 || box.width < 43.5); })
        .map((control) => `${control.getAttribute('aria-label') || control.innerText} ${Math.round(control.getBoundingClientRect().width)}x${Math.round(control.getBoundingClientRect().height)}`));
      expect(small, address).toEqual([]);
    }
  });
});

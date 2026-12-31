const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-053 Phone layout with sticky price bar', () => {
  test.use({ viewport: phone });

  test('the price stays in view and never hides the last choice', async ({ page, shop }) => {
    await shop.open('/p/configure/root-pizza', '.ctabar');
    await expect(shop.priceBar).toBeInViewport();
    const tops = await page.locator('main .group h2').evaluateAll((headings) => headings.map((h) => [h.textContent.replace(/.*?([a-z_]+) \/\/.*/s, '$1'), h.getBoundingClientRect().top]));
    expect([...tops].sort((a, b) => a[1] - b[1]).map(([name]) => name).slice(0, 6).join()).toMatch(/scale_factor.*core_kernel.*base_layer.*cheese_driver.*default_recipe.*dependencies/);
    await shop.pick('Size', /^LARGE/);
    await expect(shop.priceBar).toContainText('$17.99');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const last = await page.getByRole('checkbox', { name: /^porcini/ }).evaluate((e) => e.closest('label').getBoundingClientRect().bottom);
    expect(last).toBeLessThan((await shop.priceBar.boundingBox()).y);
  });
});

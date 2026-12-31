const { test, expect } = require('../../support/test');

test.describe('US-135 ./track.log navigation target', () => {
  test('the lookup, or the latest order of this session even when it is final', async ({ page, shop }) => {
    const track = page.getByRole('banner').getByRole('link', { name: /track\.log/ });
    await shop.open('/p/menu');
    await track.click();
    await expect(page).toHaveURL(/\/p\/lookup/);
    await shop.lookUp('MX-1014', 'jordan.lee@example.com');
    await page.waitForURL(/\/p\/track\//);
    const { token } = await shop.order().catch(() => ({ token: page.url().split('/').pop() }));
    await shop.open('/p/menu');
    await track.click();
    await expect(page).toHaveURL(new RegExp(`/p/track/${token}`));
  });
});

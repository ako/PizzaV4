const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-072 Cart persistence in the guest session', () => {
  test('survives a reload, and belongs to one browser', async ({ page, shop, otherShop }) => {
    await shop.import('The Root Pizza', 2);
    await page.reload();
    await shop.expectCount(2);
    await shop.open('/p/lookup');
    await shop.expectCount(2);
    await otherShop.open('/');
    await otherShop.expectCount(0);
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-093 Pickup details', () => {
  test('where and when', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCheckout();
    await shop.choosePickup();
    const main = page.getByRole('main');
    for (const text of ['Git Pizza MxDev — Mission Kitchen', '2140 Folsom Street, San Francisco, CA 94110', '(415) 555-0142', /~\d\d:\d\d/]) await expect(main).toContainText(text);
    await expect(page.getByLabel('CONTACT_NAME')).toBeVisible();
  });
});

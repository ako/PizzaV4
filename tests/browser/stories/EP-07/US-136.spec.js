const { test, expect } = require('../../support/test');

test.describe('US-136 Lookup abuse protection', () => {
  test('the sixth failure in ten minutes is refused, also with the right data', async ({ page, shop }) => {
    test.setTimeout(90_000);
    await shop.open('/p/lookup');
    const main = page.getByRole('main');
    for (let attempt = 1; attempt <= 5; attempt++) {
      await shop.lookUp(`MX-90${attempt}0`, 'someone@example.com');
      await expect(main).toContainText('No order found.');
    }
    await shop.lookUp('MX-1014', 'jordan.lee@example.com');
    await expect(main).toContainText('Too many attempts. Try again in 10 minutes.');
    await expect(page).toHaveURL(/\/p\/lookup/);
  });
});

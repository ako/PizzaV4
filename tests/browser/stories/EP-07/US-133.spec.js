const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-133 Look up an order by number and email', () => {
  for (const { width, height } of [desktop, tablet, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open('/p/lookup');
      await expectLikePrototype(page, 'lookup', width);
    });
  }
  for (const { width, height } of [desktop, phone]) {
    test(`not found looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.lookUp('MX-1999', 'taylor.brooks@example.com');
      await expect(page.getByRole('alert')).toContainText('No order found.');
      await expectLikePrototype(page, 'lookup-not-found', width);
    });
  }

  for (const [number, email] of [['MX-1014', 'jordan.lee@example.com'], ['mx-1014', ' Jordan.Lee@Example.com '], ['1014', 'JORDAN.LEE@EXAMPLE.COM']]) {
    test(`"${number}" with "${email}"`, async ({ page, shop }) => {
      await shop.lookUp(number, email);
      await expect(page).toHaveURL(/\/p\/track\//);
      await expect(page.locator('.trk-head')).toContainText('MX-1014');
    });
  }

  test('one message for a wrong number and a wrong email', async ({ page, shop }) => {
    const messages = [];
    for (const [number, email] of [['MX-1014', 'someone@example.com'], ['MX-9999', 'jordan.lee@example.com']]) {
      await shop.lookUp(number, email);
      messages.push((await page.getByRole('alert').filter({ hasText: 'No order found.' }).innerText()).replace(number, 'MX-n'));
    }
    expect(messages[0]).toBe(messages[1]);
  });

  test('both fields are required', async ({ page, shop }) => {
    await shop.lookUp('', '  ');
    await expect(page.getByRole('main')).toContainText('ORDER_NUMBER is required');
    await expect(page.getByRole('main')).toContainText('CONTACT_EMAIL is required');
  });
});

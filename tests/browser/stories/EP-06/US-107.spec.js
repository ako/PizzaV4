const { test, expect, expectLikePrototype, phone, desktop } = require('../../support/test');

/** Fails a payment three times; the last sheet says that the order was rolled back. */
const failThreeTimes = async (page, shop) => {
  await shop.placeOrder({ card: '0002' });
  const sheet = page.getByRole('dialog');
  for (const attempt of [1, 2]) {
    await expect(sheet).toContainText(`Attempt ${attempt} of 3 failed`, { timeout: 15_000 });
    if (attempt === 1) await sheet.getByRole('radio', { name: /9995/ }).click();
    await shop.settled();
    await sheet.getByRole('button', { name: /^Retry payment/ }).click();
  }
  await expect(sheet).toContainText('ROLLED_BACK //', { timeout: 15_000 });
  return sheet;
};

test.describe('US-107 Third failure rolls the order back', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.prototypeCart({ extras: [] });
      await failThreeTimes(page, shop);
      await expectLikePrototype(page, 'payment-third-failure', width);
    });
  }

  test('the order is cancelled, the cart stays, and a new order gets a new number', async ({ page, shop }) => {
    await shop.exampleB();
    const sheet = await failThreeTimes(page, shop);
    const first = (await sheet.innerText()).match(/MX-\d+/)[0];
    await expect(sheet).toContainText('[ROLLBACK] Order rolled back: payment failed 3 times.');
    await expect(sheet.getByRole('button', { name: /^Retry payment/ })).toHaveCount(0);
    await expect(sheet).not.toContainText(/refund/i);
    await sheet.getByRole('button', { name: 'Back to manifest' }).click();
    await expect(shop.cart.getByRole('listitem')).toHaveCount(2);
    await shop.placeOrder();
    await shop.confirmed();
    expect((await page.getByRole('dialog').innerText()).match(/MX-\d+/)[0]).not.toBe(first);
  });
});

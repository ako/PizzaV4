const { test, expect, expectLikePrototype, phone, desktop } = require('../../support/test');
const { speed } = require('../../support/server');

test.describe('US-102 Payment processing sheet', () => {
  test('a reload continues the payment', async ({ page, shop }) => {
    await shop.exampleB();
    await shop.placeOrder();
    const token = page.url().split('/').pop();
    await page.goto(`/p/track/${token}`);
    await shop.expectStatus(/QUEUED|BAKING/, 20_000);
  });

  test.describe('at normal speed', () => {
    test.skip(speed !== 1, 'needs the simulation at speed 1');
    for (const { width, height } of [desktop, phone]) {
      test(`looks like the prototype at ${width} px, and cannot be closed`, async ({ page, shop }) => {
        await page.setViewportSize({ width, height });
        await shop.prototypeCart({ extras: [] });
        await shop.openCheckout();
        await shop.fillCheckout();
        await shop.chooseCard('0005'); // stays ten seconds
        await shop.executeOrder.click();
        const sheet = page.getByRole('dialog');
        await expect(sheet).toContainText('Processing payment…');
        await expect(sheet).toContainText('[PAYMENT] Handshake with payment gateway (simulated)…');
        await expect(sheet).toContainText('Amex •••• 0005');
        await page.keyboard.press('Escape');
        await page.mouse.click(5, 5);
        await expect(sheet).toContainText('Processing payment…');
        await expect(sheet.getByRole('button', { name: 'Cancel order' })).toBeDisabled();
        // The picture of the prototype has the other card, which is gone in three seconds.
        await sheet.locator('.t-small', { hasText: 'Charging' }).evaluate((element) => {
          const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          while (texts.nextNode()) texts.currentNode.data = texts.currentNode.data.replace('Amex •••• 0005', 'Visa •••• 4242');
        });
        await expectLikePrototype(page, 'payment-processing', width);
      });
    }

    test('the result comes after three seconds', async ({ page, shop }) => {
      await shop.exampleA();
      await shop.placeOrder();
      const start = Date.now();
      await expect(page.getByRole('dialog')).toContainText('$68.62');
      await shop.confirmed();
      expect(Date.now() - start).toBeGreaterThan(1000);
      expect(Date.now() - start).toBeLessThan(7000);
    });
  });
});

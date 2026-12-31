const { test, expect, expectLikePrototype, phone, desktop } = require('../../support/test');
const { speed, query } = require('../../support/server');

test.describe('US-110 Order confirmation (DEPLOYMENT SUCCESSFUL // 200 OK)', () => {
  for (const { width, height } of [desktop, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.prototypeCart();
      await shop.placeOrder();
      await shop.confirmed();
      await expectLikePrototype(page, 'confirmation', width);
    });
  }

  test('pickup looks like the prototype', async ({ page, shop }) => {
    await page.setViewportSize(desktop);
    await shop.prototypeCart();
    await shop.placeOrder({ pickup: true });
    await shop.confirmed();
    await expectLikePrototype(page, 'confirmation-pickup', desktop.width);
  });

  test('shows and copies the hash and the link, once', async ({ page, shop, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await shop.exampleB();
    await shop.placeOrder();
    await shop.confirmed();
    const sheet = page.getByRole('dialog'), copied = () => page.evaluate(() => navigator.clipboard.readText());
    await expect(sheet).toContainText('Oven assigned when baking starts');
    await expect(sheet).toContainText(/\d\/\d ovens online · thermal load \d+%/);
    await expect(sheet).toContainText('We use your email only to let you look up this order. No emails are sent in this demo.');
    const hash = (await sheet.locator('#hash').innerText()).trim();
    expect(hash).toMatch(/^#[0-9a-f]{7}$/);
    await sheet.getByRole('button', { name: 'Copy commit hash' }).click();
    await expect.poll(copied).toBe(hash);
    const link = await sheet.getByRole('textbox', { name: 'Tracking link' }).inputValue();
    await sheet.getByRole('button', { name: 'Copy tracking link' }).click();
    await expect.poll(copied).toBe(link);
    expect(link).toMatch(/\/p\/track\/[0-9a-f]{32}$/);
    await sheet.getByRole('button', { name: 'Track this order' }).click();
    await expect(page).toHaveURL(/\/p\/track\//);
    await page.reload();
    await page.locator('.trk').waitFor();
    await expect(page.getByText('DEPLOYMENT SUCCESSFUL // 200 OK')).toHaveCount(0);
  });

  test('ETA of 05:47 to 94105 at normal speed', async ({ page, shop }) => {
    test.skip(speed !== 1, 'needs the simulation at speed 1');
    await shop.exampleB();
    await shop.placeOrder();
    await shop.confirmed();
    const [, minutes, seconds] = (await page.getByRole('dialog').innerText()).match(/ETA (\d\d):(\d\d)/);
    const eta = Number(minutes) * 60 + Number(seconds);
    expect(eta).toBeGreaterThan(335); // 05:47 less the time this test needs to read it
    const waiting = Number(query("SELECT count(*) AS n FROM Orders.CustomerOrder AS o WHERE o.Status = 'QUEUED'")[0].n);
    expect(eta).toBeLessThanOrEqual(waiting > 1 ? 349 + 90 : 349); // other orders before it may take a bake more
  });
});

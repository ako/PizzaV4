const { test, expect } = require('../../support/test');

test.describe('US-130 Rollback rejected after baking starts', () => {
  test('says why, stage by stage', async ({ page, shop }) => {
    test.setTimeout(150_000);
    await shop.exampleB();
    await shop.trackNewOrder();
    const main = page.getByRole('main'), button = page.getByRole('button', { name: 'Rollback order' });
    for (const [badge, reason] of [['BAKING', 'in the oven'], ['IN_TRANSIT', 'on its way']]) {
      await shop.expectStatus(badge, 90_000);
      await expect(main).toContainText(`ROLLBACK REJECTED — your order is already ${reason}.`);
      await expect(button).toBeDisabled();
    }
    await shop.expectStatus('DEPLOYED', 90_000);
    await expect(button).toHaveCount(0);
  });

  test('packed at the counter', async ({ page, shop }) => {
    test.setTimeout(120_000);
    await shop.import('The Root Pizza');
    await shop.trackNewOrder({ pickup: true });
    await shop.expectStatus('READY_TO_PULL', 90_000);
    await expect(page.getByRole('main')).toContainText('ROLLBACK REJECTED — your order is already packed.');
  });
});

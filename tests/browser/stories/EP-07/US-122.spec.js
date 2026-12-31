const { test, expect, expectLikePrototype, phone, desktop } = require('../../support/test');
const { speed } = require('../../support/server');

const BADGES = { QUEUED: 'QUEUED', BAKING: 'BAKING', QA_CHECK: 'QA_CHECK', READY_FOR_DISPATCH: 'DISPATCH_READY', OUT_FOR_DELIVERY: 'IN_TRANSIT', DELIVERED: 'DEPLOYED', READY_FOR_PICKUP: 'READY_TO_PULL', PICKED_UP: 'PULLED' };
const DELIVERY_STAGES = ['QUEUED', 'BAKING', 'QA_CHECK', 'DISPATCH', 'DEPLOYED'], PICKUP_STAGES = ['QUEUED', 'BAKING', 'QA_CHECK', 'READY_TO_PULL', 'PULLED'];

test.describe('US-122 Pipeline stepper', () => {
  for (const [kind, pickup, stages] of [['delivery', false, DELIVERY_STAGES], ['pickup', true, PICKUP_STAGES]]) {
    test(`${kind} goes through its five stages`, async ({ page, shop }) => {
      test.skip(speed === 1, 'takes ten minutes at speed 1; the pictures below cover that');
      test.setTimeout(240_000);
      await shop.exampleB();
      await shop.trackNewOrder({ pickup });
      const stage = page.locator('.pipeline').getByRole('listitem');
      await expect(stage).toHaveCount(5);
      for (const [index, name] of stages.entries()) await expect(stage.nth(index)).toContainText(name);
      await shop.expectStatus(pickup ? 'PULLED' : 'DEPLOYED', 200_000);
      await expect(page.locator('.pipeline')).toContainText(/QUEUEDOrder received at \d\d:\d\d.*QA_CHECKQuality check at \d\d:\d\d/);
    });
  }

  // Every state of an order next to the prototype. At speed 1, because at speed 10 a state is over before its picture is taken.
  test.describe('every state looks like the prototype', () => {
    test.skip(speed !== 1, 'needs the simulation at speed 1');
    for (const { width, height } of [desktop, phone]) {
      for (const pickup of [false, true]) {
        test(`${pickup ? 'pickup' : 'delivery'} at ${width} px`, async ({ page, shop }) => {
          test.setTimeout(1_500_000);
          await page.setViewportSize({ width, height });
          await shop.prototypeCart();
          const { token } = await shop.trackNewOrder({ pickup, address: { line1: '500 Howard Street', line2: 'Floor 4, Suite 410', zip: '94105', notes: 'Ring the call box #410.' } });
          const states = pickup ? ['READY_FOR_PICKUP', 'PICKED_UP'] : ['QUEUED', 'BAKING', 'QA_CHECK', 'READY_FOR_DISPATCH', 'OUT_FOR_DELIVERY', 'DELIVERED'];
          for (const state of states) {
            await shop.expectStatus(BADGES[state], 700_000);
            if (state === 'OUT_FOR_DELIVERY' || state === 'BAKING') await page.waitForTimeout(6000); // the courier has left the store
            if (state === 'READY_FOR_DISPATCH') await expect(page.locator('.courier').first()).toBeVisible({ timeout: 500_000 }); // as in the prototype; it can take long when all couriers are on the road
            await test.step(state, async () => { await expectLikePrototype(page, `tracking-${state}`, width, { soft: true }); });
            await shop.open(`/p/track/${token}`, '.trk');
          }
        });
      }
    }
  });
});

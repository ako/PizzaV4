const { test, expect } = require('../../support/test');
const { speed } = require('../../support/server');

test.describe('US-131 Cancelled order display', () => {
  for (const [who, number, email, text, refund] of [
    ['the store', 'MX-1025', 'kevin.nguyen@example.net', 'The store cancelled it. Reason: Customer called the store: wrong delivery address, will order again', true],
    ['the system', 'MX-1021', 'daniel.okafor@example.com', 'Payment was not completed.', false],
  ]) {
    test(`by ${who}`, async ({ page, shop }) => {
      await shop.lookUp(number, email);
      const main = page.getByRole('main');
      await expect(main).toContainText('This order was rolled back.');
      await expect(main).toContainText(text);
      if (refund) await expect(main).toContainText(/Refund of \$[\d.]+ issued to .*\(simulated\)\./);
      else await expect(main).not.toContainText(/Refund of/);
      await expect(page.getByRole('button', { name: /Cancel order|Rollback|Retry/ })).toHaveCount(0);
    });
  }

  test('by the guest', async ({ page, shop }) => {
    test.skip(speed !== 1, 'the queue is too short to cancel in at a higher speed');
    await shop.exampleB();
    await shop.trackNewOrder();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
    await expect(page.getByRole('main')).toContainText('You cancelled it.');
    await expect(page.getByRole('main')).toContainText('Refund of $26.58 issued to Visa •••• 4242 (simulated).');
  });
});

const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-024 Live build status of my active order on the home page', () => {
  test('follows the order and disappears a minute after it is done', async ({ page, shop, otherShop }) => {
    test.setTimeout(180_000);
    await shop.open('/', '.kpis');
    await expect(page.getByText('Live Build Status')).toHaveCount(0);
    await shop.import('The Root Pizza');
    const { number } = await shop.trackNewOrder({ pickup: true });
    await shop.open('/', '.kpis');
    const panel = page.getByRole('link', { name: 'Track this order' });
    await expect(panel).toContainText(number);
    await expect(panel).toContainText(/Ready at: ~\d\d:\d\d/);
    await expect(panel.locator('.log-line')).toHaveCount(3);
    await expect(panel).toContainText('QA_CHECK', { timeout: 60_000 });
    await expect(panel).toHaveAttribute('href', /\/p\/track\//);
    await expect(panel).toContainText('MONITOR PIPELINE →');
    await otherShop.open('/', '.kpis');
    await expect(otherShop.page.getByText(number)).toHaveCount(0);
    await expect(panel.locator('.badge').first()).toContainText(/PULLED/, { timeout: 60_000 });
    await expect(panel).toHaveCount(0, { timeout: 75_000 });
  });

  test('shows a failed payment with a way to retry', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.placeOrder({ pickup: true, card: '0002' });
    await expect(page.getByText('ERROR 402 // PAYMENT_FAILED')).toBeVisible({ timeout: 15_000 });
    await shop.open('/', '.kpis');
    const panel = page.getByRole('link', { name: 'Track this order' });
    await expect(panel).toContainText('PAYMENT_FAILED');
    await panel.click();
    await expect(page.getByText(/Retry payment/i).first()).toBeVisible();
  });
});

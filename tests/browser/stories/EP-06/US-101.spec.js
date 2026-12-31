const { test, expect } = require('../../support/test');

test.describe('US-101 Choose a payment method and demo test card', () => {
  test('three simulated methods, five test cards, and never a card number', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    await shop.openCheckout();
    await expect(page.getByRole('radiogroup', { name: 'Payment method' }).getByRole('radio')).toHaveText([/Card/, /Apple Pay/, /Google Pay/]);
    const cards = page.getByRole('radiogroup', { name: 'Demo test card' });
    await expect(cards.getByRole('radio')).toHaveText([/Visa •••• 4242.*Approves/s, /Mastercard •••• 4444.*Approves/s, /Visa •••• 0002.*Declined/s, /Visa •••• 9995.*Insufficient funds/s, /Amex •••• 0005.*Gateway timeout/s]);
    await expect(page.getByText('SIMULATED', { exact: true })).toBeVisible();
    const purposes = await page.locator('input').evaluateAll((all) => all.map((one) => `${one.autocomplete} ${one.placeholder} ${one.getAttribute('aria-label')}`).join('|'));
    expect(purposes).not.toMatch(/cc-|card number|cvc|expir/i);
    await page.getByRole('radio', { name: /Apple Pay/ }).click();
    await expect(cards).toHaveCount(0);
  });
});

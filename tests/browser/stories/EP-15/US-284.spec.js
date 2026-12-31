const { test, expect } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-284 Field validation messages', () => {
  test('a message at every field, a summary, and focus on the first', async ({ page, shop }) => {
    const count = () => Number(query("SELECT count(*) AS n FROM Orders.CustomerOrder AS o WHERE o.\"Source\" = 'GUEST' AND o.ContactName = 'Nobody'")[0].n);
    const before = count();
    await shop.exampleB();
    await shop.openCheckout();
    await shop.fillCheckout({ address: { line1: '   ', zip: '9410' }, contact: { name: 'Nobody', email: 'nobody', phone: '12' } });
    await shop.executeOrder.click();
    const main = page.getByRole('main'), street = page.getByLabel('ADDRESS_LINE_1').first();
    await expect(main).toContainText('ADDRESS_LINE_1 is required');
    await expect(street).toBeFocused();
    const invalid = page.locator('.field.invalid');
    expect(await invalid.count()).toBeGreaterThanOrEqual(3);
    // The message belongs to its field for a screen reader.
    await expect(street).toHaveAccessibleDescription(/ADDRESS_LINE_1 is required/);
    await expect(street).toHaveAttribute('aria-invalid', 'true');
    // The summary leads to the fields.
    const summary = page.locator('.error-summary, [role=alert]').filter({ hasText: 'CONTACT_EMAIL' }).first();
    await summary.getByRole('link', { name: /CONTACT_EMAIL/ }).or(summary.getByRole('button', { name: /CONTACT_EMAIL/ })).first().click();
    await expect(page.getByLabel('CONTACT_EMAIL').first()).toBeFocused();
    // A corrected field loses its message at once.
    await street.fill('500 Howard Street');
    await page.keyboard.press('Tab');
    await expect(page.getByText('ADDRESS_LINE_1 is required')).toHaveCount(0);
    expect(count()).toBe(before);
  });
});

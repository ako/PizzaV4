const { test, expect } = require('../../support/test');

test.describe('US-167 Print the receipt', () => {
  test('prints only the receipt', async ({ page, shop }) => {
    await page.addInitScript(() => { window.print = () => { window.printed = (window.printed || 0) + 1; }; });
    await shop.lookUp('MX-1014', 'jordan.lee@example.com');
    await page.waitForURL(/\/p\/track\//);
    await shop.open(page.url().replace('/track/', '/order/'), '.print-area');
    const note = page.getByText('Not a tax invoice', { exact: false });
    await expect(note).toBeHidden();
    await page.getByRole('button', { name: /print/i }).click();
    await expect.poll(() => page.evaluate(() => window.printed)).toBe(1);

    await page.emulateMedia({ media: 'print' });
    await expect(note).toBeVisible();
    for (const hidden of ['.app-header', '.sidebar', '.demo-banner', '.app-footer', '.bottom-nav']) await expect(page.locator(hidden).first(), hidden).toBeHidden();
    await expect(page.locator('.print-area button:visible')).toHaveCount(0);
    const paper = page.locator('.print-area');
    for (const text of ['Mission Kitchen', '2140 Folsom Street', '(415) 555-0142', 'MX-1014', 'e0ed6e6', 'Inferno Payload', '$68.62', 'Visa']) await expect(paper).toContainText(text, { useInnerText: true });
  });
});

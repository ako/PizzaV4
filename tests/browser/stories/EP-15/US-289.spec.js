const { test, expect } = require('../../support/test');

const TECHNICAL = /com\.mendix|MendixRuntimeException|java\.|SELECT .* FROM |\.page\.xml|\/home\/|at line \d+|microflow|nanoflow|Orders\.CustomerOrder|Web\.[A-Z]/i;

test.describe('US-289 No technical details exposed', () => {
  test('error pages show themed text only, the same every time', async ({ page, shop }) => {
    const trace = async (path) => { await shop.open(path, '.err-page'); await page.waitForTimeout(300); return page.locator('.trace').innerText(); };
    for (const path of ['/p/not-found', '/p/error/ERR-20260101-120000-0000']) {
      const first = await trace(path);
      expect(first).toBe(await trace(path));
      expect((await page.locator('body').innerText()).replace('OvenCluster', '')).not.toMatch(TECHNICAL);
    }
  });

  test('text in an address is shown as text', async ({ page }) => {
    await page.goto('/p/error/%3Cimg%20src=x%20onerror=alert(1)%3E');
    const main = page.getByRole('main');
    await expect(main).toContainText('INCIDENT_ID');
    await expect(main.locator('img[src=x]')).toHaveCount(0);
    await expect(main).not.toContainText('onerror');
  });

  test('the error dialog of the platform never shows', async ({ page, shop }) => {
    await shop.open('/p/search/The%20Root%20Pizza', 'article');
    await page.route('**/xas/**', (route) => route.fulfill({ status: 560, contentType: 'application/json', body: JSON.stringify({ type: 'exception', message: 'com.mendix.modules.microflowengine.MicroflowException: secret', stacktrace: 'at line 1' }) }));
    await shop.card('The Root Pizza').getByRole('button', { name: 'Add The Root Pizza' }).click();
    await page.waitForURL(/\/error\/ERR-/);
    await page.locator('.err-page').waitFor().catch(() => {});
    await expect(page.locator('.mx-dialog:visible')).toHaveCount(0);
    await page.unrouteAll();
    await page.reload();
    expect(await page.locator('body').innerText()).not.toMatch(/com\.mendix|secret/);
  });
});

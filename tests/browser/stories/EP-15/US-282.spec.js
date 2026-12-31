const fs = require('fs');
const path = require('path');
const { test, expect, expectLikePrototype, phone, desktop, tablet } = require('../../support/test');

const runtimeLog = () => fs.readFileSync(process.env.RUNTIME_LOG || path.join(__dirname, '../../../../.mxcli/runtime.log'), 'utf8');

test.describe('US-282 Unexpected error (500)', () => {
  for (const { width, height } of [desktop, tablet, phone]) {
    test(`looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await shop.open('/p/error/ERR-20260101-120000-0000', '.err-page');
      await expectLikePrototype(page, 'unexpected-error', width);
    });
  }

  // Needs the app with --constant Web.FailureTest=true, as RUN/delivery-notes.md describes.
  test('a failure on the server shows the page with an id that is in the log', async ({ page }) => {
    test.skip(process.env.FAILURE_TEST !== 'true', 'needs the app with Web.FailureTest=true');
    await page.goto('/p/order/fail-on-purpose');
    await page.waitForURL(/\/p\/error\//);
    const main = page.getByRole('main');
    await expect(main).toContainText('SEG_FAULT');
    await expect(main).toContainText('Your manifest and orders are safe.');
    const id = page.url().split('/').pop();
    expect(id).toMatch(/^ERR-\d{8}-\d{6}-[0-9A-F]{4}$/);
    await expect(main).toContainText(id);
    await expect.poll(runtimeLog).toContain(`INCIDENT_ID ${id}`);
    const retried = page.waitForRequest((request) => request.url().endsWith('/p/order/fail-on-purpose'));
    await page.getByRole('button', { name: 'Try again' }).click();
    await retried;
  });
});

// Writes reference/<page>-<width>.png from the clickable prototype. Only the prototype can write these pictures;
// a test run never does. Usage: PROTOTYPE_URL=https://…/08-prototype/customer node support/capture-prototype.js [page …]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const pages = require('./prototype-pages');
const { takePicture, HEIGHTS } = require('./picture');

(async () => {
  const base = process.env.PROTOTYPE_URL || 'http://127.0.0.1:9100/08-prototype/customer';
  const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(pages);
  const browser = await chromium.launch();
  for (const name of names) {
    const { url, widths, hide, remove, heights, part, ready, steps } = pages[name];
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: HEIGHTS[width] }, timezoneId: 'America/Los_Angeles', locale: 'en-US', reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.goto(`${base}/${url}`, { waitUntil: 'networkidle' });
      if (steps) await steps(page);
      if (ready) await page.getByText(ready).first().waitFor({ timeout: 40_000 });
      await page.waitForTimeout(800);
      fs.writeFileSync(path.join(__dirname, '../reference', `${name}-${width}.png`), await takePicture(page, { hide, remove, heights, part }));
      await context.close();
    }
    console.log(name);
  }
  await browser.close();
})();

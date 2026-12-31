// The test function of this project: a visitor with a shop, and checks that hold for every page.
const fs = require('fs');
const path = require('path');
const base = require('playwright/test');
const { Shop } = require('./shop');
const pages = require('./prototype-pages');
const { takePicture } = require('./picture');
const { comparePictures, readReference } = require('./compare');

/** Pictures of what differs: prototype | app | differences in red. */
const DIFFERENCES = path.join(__dirname, '../results/differences');

/** Remembers every toast of the page, for a test that looks after it has disappeared. */
function rememberToasts() {
  window.shownToasts = [];
  new MutationObserver((changes) => changes.forEach(({ addedNodes }) => addedNodes.forEach((node) => {
    if (node.nodeType === 1 && node.classList.contains('toast')) window.shownToasts.push(node.textContent);
  }))).observe(document, { childList: true, subtree: true });
}

/** Gives the session of a visitor back; a runtime without a licence has only six. */
async function leave(page) {
  if (page.isClosed()) return;
  // Not mx.logout(): that reloads the page. And first away from the page: its next live update would take a new session.
  await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
  await page.goto('about:blank').catch(() => {});
  const url = base.test.info().project.use.baseURL + '/xas/', { request } = page.context();
  if (!(await page.context().cookies(url)).some((cookie) => cookie.name.includes('XASSESSIONID'))) return;
  const answer = await request.post(url, { data: { action: 'get_session_data', params: {} } }).then((response) => response.json()).catch(() => ({}));
  if (answer.csrftoken) await request.post(url, { headers: { 'X-Csrf-Token': answer.csrftoken }, data: { action: 'logout', params: {} } }).catch(() => {});
}

/** For `mxcli report tests --journeys-cmd`: which test ran when, so that the report knows which microflows it reached. */
function recordJourney(start) {
  if (!process.env.MXCLI_JOURNEY_LOG) return;
  const { titlePath, status } = base.test.info();
  fs.appendFileSync(process.env.MXCLI_JOURNEY_LOG, JSON.stringify({ journey: titlePath[1], step: titlePath.slice(2).join(', '), start, end: new Date(), status, checks: [titlePath.at(-1)] }) + '\n');
}

const test = base.test.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(rememberToasts);
    const start = new Date();
    await use(page);
    recordJourney(start);
    await leave(page);
    base.expect(errors, 'JavaScript errors on the page').toEqual([]);
  },
  shop: async ({ page }, use) => use(new Shop(page)),
  /** A second visitor: another browser with its own session. */
  otherShop: async ({ browser, contextOptions, baseURL }, use) => {
    const context = await browser.newContext({ ...contextOptions, baseURL, timezoneId: 'America/Los_Angeles', locale: 'en-US' });
    const page = await context.newPage();
    await page.addInitScript(rememberToasts);
    await use(new Shop(page));
    await leave(page);
    await context.close();
  },
});

/**
 * Compares the page with the prototype at a width. Allowed is the share of pixels (in %) that may differ;
 * a value above the default needs a reason at the place where it is used.
 */
async function expectLikePrototype(page, name, width, { allowed = 0.025, soft = false } = {}) {
  const { hide, remove, heights, part } = pages[name];
  let result;
  for (let attempt = 0; attempt < 3; attempt += 1) { // a live update can fall between fixing the values and the picture
    const actual = await takePicture(page, { hide, remove, heights, part, width });
    const helper = await page.context().newPage();
    result = await comparePictures(helper, readReference(name, width), actual);
    await helper.close();
    if (result.percent <= allowed) break;
  }
  base.test.info().annotations.push({ type: 'difference', description: `${name} ${width}px: ${result.percent.toFixed(3)} %` });
  if (result.percent > allowed) {
    fs.mkdirSync(DIFFERENCES, { recursive: true });
    fs.writeFileSync(path.join(DIFFERENCES, `${name}-${width}.png`), Buffer.from(result.picture, 'base64'));
  }
  if (result.percent > allowed) await base.test.info().attach(`${name}-${width}: prototype, app, difference`, { body: Buffer.from(result.picture, 'base64'), contentType: 'image/png' });
  (soft ? base.expect.soft : base.expect)(result.percent, `${name} at ${width} px differs from the prototype (sizes ${result.sizes.join(' and ')})`).toBeLessThanOrEqual(allowed);
}

module.exports = { test, expect: base.expect, expectLikePrototype, phone: { width: 390, height: 844 }, tablet: { width: 800, height: 1100 }, desktop: { width: 1440, height: 900 } };

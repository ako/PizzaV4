// Measures the main journeys for `mxcli report performance` and `mxcli report tests`:
// every step a few times, one JSON line per step and run in $MXCLI_JOURNEY_LOG.
const fs = require('fs');
const { chromium } = require('playwright');
const { Shop } = require('../support/shop');

const RUNS = Number(process.env.RUNS || 4), log = process.env.MXCLI_JOURNEY_LOG || 'results/journeys.jsonl';
const baseURL = process.env.APP_URL || 'http://127.0.0.1:8080';

async function visit(browser, run) {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage(), shop = new Shop(page);
  /** From the action until the page shows its result. */
  const step = async (journey, name, pages, checks, action) => {
    const start = new Date();
    await action();
    const end = new Date();
    fs.appendFileSync(log, JSON.stringify({ journey, step: name, run, start, end, browserMs: end - start, status: 'passed', pages, checks }) + '\n');
    await shop.settled();
  };
  const shows = (selector) => page.locator(selector).first().waitFor();

  await step('Order a pizza', 'open the home page', ['Web.Home'], ['sees the featured modules'], async () => { await page.goto('/'); await shows('.pcard'); });
  await step('Order a pizza', 'open the menu', ['Web.MenuCategory'], ['sees the pizzas'], async () => { await page.goto('/p/menu/pizzas.json'); await shows('article'); });
  await step('Order a pizza', 'search', ['Web.MenuSearch'], ['sees the results'], async () => { await page.goto('/p/search/root'); await shows('article'); });
  await step('Order a pizza', 'open the configurator', ['Web.Configure'], ['sees the price'], async () => { await page.goto('/p/configure/inferno-payload'); await shows('.ctabar'); });
  await step('Order a pizza', 'choose a size', ['Web.Configure'], ['the price changes'], async () => {
    await page.getByRole('radiogroup', { name: 'Size' }).getByRole('radio', { name: /^Large/i }).click();
    await page.locator('.ctabar', { hasText: '$22.50' }).waitFor();
  });
  await step('Order a pizza', 'add to the cart', ['Web.Configure'], ['the cart counts it'], async () => { await page.getByRole('button', { name: 'Add to cart' }).click(); await shows('button[aria-label="Cart (manifest), 1 items"]'); });
  await step('Order a pizza', 'open the checkout', ['Web.Checkout'], ['sees the total'], async () => { await page.goto('/p/checkout'); await shows('.co'); });
  await shop.fillCheckout();
  await step('Order a pizza', 'place the order', ['Web.Checkout', 'Web.Payment'], ['the payment runs'], async () => { await shop.executeOrder.click(); await page.waitForURL(/\/p\/pay\//); await shows('[role=dialog]'); });
  await shop.confirmed();
  await page.getByText('MONITOR PIPELINE').click();
  await page.waitForURL(/\/p\/track\//);
  const token = page.url().split('/').pop();
  await step('Follow an order', 'open the tracking page', ['Web.Track'], ['sees the stages'], async () => { await page.goto(`/p/track/${token}`); await shows('.trk'); });
  await step('Follow an order', 'open the receipt', ['Web.Receipt'], ['sees the amounts'], async () => { await page.goto(`/p/order/${token}`); await shows('main h1'); });
  await step('Follow an order', 'find an order', ['Web.Lookup', 'Web.Track'], ['the order opens'], async () => { await shop.lookUp('MX-1014', 'jordan.lee@example.com'); await page.waitForURL(/\/p\/(track|order)\//); });

  // Gives the session back: a runtime without a licence has only six.
  await page.goto('about:blank');
  const url = `${baseURL}/xas/`;
  const { csrftoken } = await context.request.post(url, { data: { action: 'get_session_data', params: {} } }).then((answer) => answer.json());
  await context.request.post(url, { headers: { 'X-Csrf-Token': csrftoken }, data: { action: 'logout', params: {} } });
  await context.close();
}

(async () => {
  const browser = await chromium.launch();
  for (let run = 0; run <= RUNS; run += 1) await visit(browser, run); // run 0 warms up
  await browser.close();
})();

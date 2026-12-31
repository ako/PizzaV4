// Automatic accessibility check of every screen (WCAG 2.2 A and AA) with axe: nothing serious or critical is allowed.
const { test, expect, phone, desktop } = require('../support/test');
const axe = require.resolve('axe-core/axe.min.js');

// Colours of the prototype that are below 4.5 : 1. The pages must look exactly like the prototype, so they stay; anything new is a failure.
// #6e6e6e is accepted by the design system (accessibility.md 3.5, comments and log times). The others are reported in docs/delivery-notes.md.
const PROTOTYPE_COLOURS = [['#6e6e6e'], ['#a28d79', '#353535'], ['#a28d79', '#362b19'], ['#ff5555', '#4e3020'], ['#ff5555', '#3b2626'], ['#ff5555', '#442f2f']];

async function check(page, name) {
  await page.waitForTimeout(600); // the page has faded in
  await page.addScriptTag({ path: axe });
  const problems = await page.evaluate(async (accepted) => {
    const result = await window.axe.run(document.querySelector('[role=dialog][aria-modal=true]') || document, { // what is behind a dialog is dimmed and out of reach
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      // Experimental in axe; the design gives themed commands a plain name on purpose ("git checkout menu" is "Open the menu").
      rules: { 'label-content-name-mismatch': { enabled: false } },
    });
    const isAccepted = ({ any }) => any.some(({ data }) => data && accepted.some(([text, back]) => data.fgColor === text && (!back || data.bgColor === back)));
    return result.violations.filter(({ impact }) => ['serious', 'critical'].includes(impact))
      .map(({ id, nodes }) => [id, nodes.filter((node) => !isAccepted(node))]).filter(([, nodes]) => nodes.length > 0)
      .map(([id, nodes]) => `${id} (${nodes.length}): ${nodes.slice(0, 4).map((node) => `${node.target.join(' ')} ${node.any[0]?.message || node.all[0]?.message || ''}`).join(' | ')}`);
  }, PROTOTYPE_COLOURS);
  expect.soft(problems, name).toEqual([]);
}

const PAGES = [
  ['home', '/', 'main'], ['menu', '/p/menu/pizzas.json', 'article'], ['search', '/p/search/pizza', 'article'], ['configurator', '/p/configure/inferno-payload', '.ctabar'],
  ['lookup', '/p/lookup', 'main .field'], ['not found', '/p/not-found', '.err-page'], ['error', '/p/error/ERR-20260101-120000-0000', '.err-page'], ['invalid tracking link', '/p/track/nothing', 'main h1'],
];

for (const [size, use] of [['desktop', desktop], ['phone', phone]]) {
  for (const [name, address, ready] of PAGES) {
    test(`${name} on a ${size}`, async ({ page, shop }) => {
      await page.setViewportSize(use);
      await shop.open(address, ready);
      await check(page, name);
    });
  }

  test(`from cart to receipt on a ${size}`, async ({ page, shop }) => {
    test.setTimeout(150_000);
    await page.setViewportSize(use);
    await shop.exampleB();
    await shop.openCart();
    await check(page, 'cart');
    await shop.openCheckout();
    await shop.executeOrder.click();
    await expect(page.locator('.field-error:visible').first()).toBeVisible();
    await check(page, 'checkout with messages');
    await shop.placeOrder({ card: '0002' });
    await expect(page.getByText('Card declined by issuer').first()).toBeVisible({ timeout: 20_000 });
    await check(page, 'failed payment');
    await shop.chooseCard('4242');
    await page.getByRole('button', { name: /Retry payment/ }).click();
    await shop.confirmed();
    await check(page, 'confirmation');
    await page.getByText('MONITOR PIPELINE').click();
    await page.waitForURL(/\/p\/track\//);
    await page.locator('.trk').waitFor();
    await check(page, 'tracking');
    await shop.open(page.url().replace('/track/', '/order/'), 'main h1');
    await check(page, 'receipt');
  });
}

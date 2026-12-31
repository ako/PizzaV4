// Takes a picture in which everything that changes from order to order or minute to minute has a fixed value,
// so that the app and the prototype can be compared pixel by pixel.
const HEIGHTS = { 1440: 900, 800: 1100, 390: 844 };

const CALM = `
  .proto-fab, .proto-panel, .toasts { display: none !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
`;

/** Replaces order numbers, hashes, times and measurements by fixed text of the same length. */
function fixValues() {
  const rules = [
    [/MX-\d{4}/g, 'MX-1000'],
    [/#[0-9a-f]{7}\b/g, '#0000000'],
    [/(txn|rfd)_sim_[0-9a-f]+/g, '$1_sim_000000000000'],
    [/ERR-\d{8}-\d{6}-[0-9A-F]{4}/g, 'ERR-20260101-000000-0000'],
    [/\b20\d\d-\d\d-\d\d\b/g, '2026-01-01'],
    [/\b\d\d:\d\d:\d\d\b/g, '00:00:00'],
    [/\b\d\d:\d\d\b/g, '00:00'],
    [/position \d+/g, 'position 1'],
    [/LATENCY \d+ ms/g, 'LATENCY 10 ms'],
  ];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    let text = node.nodeValue;
    for (const [pattern, value] of rules) text = text.replace(pattern, value);
    if (text !== node.nodeValue) node.nodeValue = text;
  }
  for (const position of document.querySelectorAll('[role=dialog] .t-body-long strong')) position.textContent = '1'; // in the build queue
  if (document.activeElement) document.activeElement.blur();
}

/** hide: selectors of live values; they keep their place but are not drawn. remove: parts only one side has.
 * part: only this element, for dialogs that lie over another page. */
async function takePicture(page, { hide = [], remove = [], heights = {}, part, width } = {}) {
  if (width) await page.setViewportSize({ width, height: HEIGHTS[width] || 900 });
  if (part) await page.setViewportSize({ width: width || page.viewportSize().width, height: 1700 }); // tall enough to show a dialog without scrolling
  let css = CALM;
  if (hide.length) css += `${hide.join(', ')} { visibility: hidden !important; }`;
  if (remove.length) css += `${remove.join(', ')} { display: none !important; }`;
  for (const [selector, height] of Object.entries(heights)) css += `${selector} { height: ${height}px !important; min-height: 0 !important; max-height: none !important; overflow: hidden !important; }`;
  if (part) css += `${part} { border-radius: 0 !important; }`; // the page behind it shows at rounded corners
  await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((image) => { // also the ones below the fold
    image.loading = 'eager';
    return image.decode().catch(() => {});
  })));
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.evaluate(fixValues);
  return part ? page.locator(part).first().screenshot() : page.screenshot({ fullPage: true });
}

module.exports = { takePicture, HEIGHTS };

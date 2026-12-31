// The prototype pages the app is compared with: name -> address, and what only the prototype has.
const phone = 390, tablet = 800, desktop = 1440;
const all = [desktop, tablet, phone];
// What the simulation decides: which kitchen lines there are, how far the order is, who brings it.
const liveTracking = ['.logbox', '.stage-detail', '.map-pin.courier', '.eta-row', '.courier'];
// The live log and the detail under the stages are as tall as what they say at that moment; both sides get the same height.
const fixedHeights = { '.logbox': 300, '.stage-detail': 64 };
const liveConfirmation = ['.tile:nth-child(1) .t-price-lg', '.tile:nth-child(2) .c-green', 'input'];
/** Fails twice more with the card without funds, as the test in the app does. */
const failThreeTimes = async (page) => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await page.getByRole('radio', { name: /9995/ }).click({ timeout: 15_000 });
    await page.getByRole('button', { name: /^Retry payment/ }).click();
  }
};
module.exports = {
  // The figures are live. The remark "Values shown are an example." is not true for the app, which shows real figures.
  'home': { url: 'SCR-01-home.html', widths: all, hide: ['.kpi .v', '.kpi .px', '.kpi .sub', '.kpi .units'], remove: ['.kpis + p'] },
  // The button that opens the dietary filter (US-033) is not in the prototype.
  // The prototype hides its cart bar while the cart is empty, but a style rule on phones shows it anyway.
  'menu-pizzas': { url: 'SCR-02-menu.html?state=results', widths: all, remove: ['.filter-toggle', '.phone-cartbar'] },
  'menu-sides': { url: 'SCR-02-menu.html?cat=sides', widths: [desktop, phone], remove: ['.filter-toggle', '.phone-cartbar'] },
  'menu-no-results': { url: 'SCR-02-menu.html?q=anchovies', widths: [desktop, phone], remove: ['.filter-toggle', '.phone-cartbar'] },
  'configurator': { url: 'SCR-03-pizza-configurator.html?p=PZ-05', widths: all },
  'item-info': { url: 'SCR-04-item-info.html?state=default', widths: [desktop, phone], part: '.modal' },
  'item-info-drink': { url: 'SCR-04-item-info.html?state=drink', widths: [desktop, phone], part: '.modal' },
  'item-info-pizza': { url: 'SCR-04-item-info.html?state=pizza', widths: [desktop, phone], part: '.modal' },
  'item-info-sold-out': { url: 'SCR-04-item-info.html?state=sold-out', widths: [desktop, phone], part: '.modal' },
  'cart-empty': { url: 'SCR-05-cart.html?state=empty', widths: [desktop, phone], part: '.drawer' },
  'cart': { url: 'SCR-05-cart.html?state=coupon-valid', widths: [desktop, phone], part: '.drawer' },
  'checkout-empty-form': { url: 'SCR-06-checkout.html?state=guest', widths: all },
  'checkout-filled': { url: 'SCR-06-checkout.html?state=guest-filled', widths: [desktop, phone] },
  'checkout-errors': { url: 'SCR-06-checkout.html?state=errors', widths: [desktop, phone] },
  'checkout-outside-zone': { url: 'SCR-06-checkout.html?state=outside-zone', widths: [desktop, phone] },
  'checkout-pickup': { url: 'SCR-06-checkout.html?state=pickup', widths: [desktop, phone], hide: ['.co > div > section:nth-child(2) p'] },
  'payment-processing': { url: 'SCR-07-payment-sheet.html?state=processing', widths: [desktop, phone], part: '.modal', hide: ['.modal .progress i'] /* it moves */ },
  'payment-declined': { url: 'SCR-07-payment-sheet.html?state=declined', widths: [desktop, phone], part: '.modal', ready: 'ERROR 402 // PAYMENT_FAILED' },
  'payment-third-failure': { url: 'SCR-07-payment-sheet.html?state=declined', widths: [desktop, phone], part: '.modal', ready: 'ROLLED_BACK //', steps: failThreeTimes },
  'confirmation-pickup': { url: 'SCR-08-order-confirmation.html?state=pickup', widths: [desktop], part: '.modal', hide: liveConfirmation },
  'confirmation': { url: 'SCR-08-order-confirmation.html?state=default', widths: [desktop, phone], part: '.modal', hide: liveConfirmation },
  'tracking-QUEUED': { url: 'SCR-09-order-tracking.html?state=QUEUED', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-BAKING': { url: 'SCR-09-order-tracking.html?state=BAKING', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-QA_CHECK': { url: 'SCR-09-order-tracking.html?state=QA_CHECK', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-READY_FOR_DISPATCH': { url: 'SCR-09-order-tracking.html?state=READY_FOR_DISPATCH', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-OUT_FOR_DELIVERY': { url: 'SCR-09-order-tracking.html?state=OUT_FOR_DELIVERY', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-DELIVERED': { url: 'SCR-09-order-tracking.html?state=DELIVERED', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-PAYMENT_FAILED': { url: 'SCR-09-order-tracking.html?state=PAYMENT_FAILED', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-CANCELLED': { url: 'SCR-09-order-tracking.html?state=CANCELLED', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-READY_FOR_PICKUP': { url: 'SCR-09-order-tracking.html?state=READY_FOR_PICKUP', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-PICKED_UP': { url: 'SCR-09-order-tracking.html?state=PICKED_UP', widths: [desktop, phone], hide: liveTracking, heights: fixedHeights },
  'tracking-invalid': { url: 'SCR-09-order-tracking.html?state=invalid', widths: [desktop, phone] },
  'lookup': { url: 'SCR-10-track-order-lookup.html?state=empty', widths: all, remove: ['.panel ~ p.t-small.c-muted.mt-16'] },
  'lookup-not-found': { url: 'SCR-10-track-order-lookup.html?state=not-found', widths: [desktop, phone], remove: ['.panel ~ p.t-small.c-muted.mt-16'] },
  'receipt-completed': { url: 'SCR-13-order-detail-and-receipt.html?state=completed', widths: all },
  'receipt-cancelled': { url: 'SCR-13-order-detail-and-receipt.html?state=cancelled', widths: [desktop, phone] },
  'not-found': { url: 'SCR-40-not-found.html?what=/p/account/orders', widths: all },
  'unexpected-error': { url: 'SCR-41-unexpected-error.html', widths: all },
};

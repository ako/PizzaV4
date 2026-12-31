const { test, expect } = require('../support/test');
const { orderLog, speed } = require('../support/server');

const HOME = { address: { line1: '2290 Mission Street', line2: 'Apt 5', zip: '94110', notes: '' }, contact: { name: 'Taylor Brooks', email: 'taylor.brooks@example.com', phone: '(415) 555-0128' } };

test('E2E-01 a guest orders a pizza and follows it to the door', async ({ page, shop, otherShop }) => {
  test.setTimeout(720_000);
  await test.step('from the home page to the menu', async () => {
    await shop.open('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Architect Your');
    await expect(page.getByText('DEMO MODE').first()).toBeVisible();
    await page.getByRole('main').getByText('git checkout menu').first().click();
    await expect(page.getByRole('tab', { name: /pizzas\.json/ })).toHaveAttribute('aria-selected', 'true');
    await expect(shop.card('Inferno Payload')).toContainText('$18.49');
    await expect(shop.card('Inferno Payload')).toContainText('HOT');
  });
  await test.step('configure a pizza, add a drink', async () => {
    await shop.configure('inferno-payload', { size: 'Large', extras: ['cherry_tomatoes'] });
    await expect(shop.priceBar).toContainText('$25.00');
    await shop.addToCart();
    await shop.import('Mate Compiler Tonic');
    await shop.expectCount(2);
  });
  await test.step('a coupon in the cart', async () => {
    await shop.openCart();
    await expect(shop.cart).toContainText('$29.50');
    await shop.applyCoupon('GITHUB_STUDENT');
    await expect(shop.cart).toContainText('−$4.43');
    await page.keyboard.press('Escape');
  });
  await test.step('checkout and payment', async () => {
    await shop.openCheckout();
    await shop.fillCheckout(HOME);
    await shop.chooseCard('4242');
    for (const amount of ['$29.50', '−$4.43', '$3.99', '$2.16', '$3.76', '$34.98']) await expect(page.locator('main')).toContainText(amount);
    await shop.executeOrder.click();
    await page.waitForURL(/\/p\/pay\//);
    await shop.confirmed();
    await expect(page.locator('body')).toContainText(/txn_sim_[0-9a-f]{12}/);
    await shop.expectCount(0);
  });
  await page.getByText('MONITOR PIPELINE').click();
  await page.waitForURL(/\/p\/track\//);
  await page.locator('.trk').waitFor();
  const order = await shop.order();
  await test.step('to the door, without reloading', async () => {
    await shop.expectStatus('DEPLOYED', 700_000 / Math.max(1, speed / 3));
    await expect(page.locator('main')).toContainText('Enjoy your build!');
    const steps = orderLog(order.number).map((line) => line.text);
    const expected = ['PAYMENT_PENDING', 'QUEUED', 'BAKING', 'QA_CHECK', 'READY_FOR_DISPATCH', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    expected.forEach((status) => expect(steps.filter((text) => text.includes(`-> ${status} `)), status).toHaveLength(1));
  });
  await test.step('the link shows the same order to somebody else', async () => {
    await otherShop.open(`/p/track/${order.token}`, '.trk');
    await otherShop.expectStatus('DEPLOYED');
  });
});

test('E2E-02 a refused card, another way to pay, and the same order', async ({ page, shop }) => {
  test.setTimeout(400_000);
  await shop.exampleB();
  await shop.placeOrder({ card: '0002' });
  await expect(page.getByText('Card declined by issuer').first()).toBeVisible({ timeout: 20_000 });
  await shop.expectCount(2);
  await page.getByRole('radio', { name: /Apple Pay/ }).click();
  await shop.settled();
  await page.getByRole('button', { name: /Retry payment/ }).click();
  await shop.confirmed();
  await shop.expectCount(0);
  await page.getByText('MONITOR PIPELINE').click();
  await page.waitForURL(/\/p\/track\//);
  await page.locator('.trk').waitFor();
  const order = await shop.order();
  const steps = orderLog(order.number).map((line) => line.text.match(/(\w+ -> \w+) by (\S+)/).slice(1, 3).join(' '));
  expect(steps.slice(0, 4)).toEqual(['NEW -> PAYMENT_PENDING guest', 'PAYMENT_PENDING -> PAYMENT_FAILED sim/payment-gateway', 'PAYMENT_FAILED -> PAYMENT_PENDING guest', 'PAYMENT_PENDING -> QUEUED sim/payment-gateway']);
  await page.goto(`/p/order/${order.token}`);
  await expect(page.locator('main')).toContainText('$26.58');
  await expect(page.locator('main')).toContainText('Apple Pay');
});

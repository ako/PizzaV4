// What a visitor does in the shop, in the words of the shop.
const { expect } = require('playwright/test');

const DELIVERY = { line1: '500 Howard Street', line2: 'Floor 4', zip: '94105', notes: 'Call on arrival.' };
const CONTACT = { name: 'Taylor Brooks', email: 'taylor.brooks@example.com', phone: '(415) 555-0128' };

// What the prototype has filled in on its example pages.
const PROTOTYPE_DELIVERY = { line1: '2290 Mission Street', line2: 'Apt 5', zip: '94110', notes: 'Gate code 2048, leave at the door.' };

class Shop {
  constructor(page) {
    this.page = page;
    this.cart = page.getByRole('dialog', { name: 'MANIFEST.LOCK — your cart' });
    this.cartButton = page.getByRole('button', { name: /^Cart \(manifest\)/ });
    this.toasts = page.locator('.toasts .toast');
    this.priceBar = page.locator('.ctabar');
    this.executeOrder = page.locator('.btn:visible').filter({ hasText: 'Execute Order' }).first();
  }

  /** Opens an address and waits until the page has its data. */
  async open(address, ready = 'main') {
    await this.page.goto(address);
    await this.page.locator(ready).first().waitFor();
    await this.settled();
  }

  /** Waits until no request is running and React has drawn the answer. */
  async settled() {
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(100);
  }

  card(name) {
    return this.page.locator('article').filter({ has: this.page.getByRole('heading', { name, exact: true }) }).first();
  }

  /** A message that is shown, or was shown since the page was loaded: it disappears after four seconds. */
  async expectToast(text) {
    await expect(async () => {
      const shown = await this.page.evaluate(() => window.shownToasts || []);
      expect(shown).toContainEqual(typeof text === 'string' ? expect.stringContaining(text) : expect.stringMatching(text));
    }).toPass({ timeout: 10_000 });
  }

  async expectCount(count) {
    await expect(this.cartButton).toHaveAccessibleName(`Cart (manifest), ${count} items`);
  }

  /** + import on the card of a product, found with the search. */
  async import(name, times = 1) {
    await this.open(`/p/search/${encodeURIComponent(name)}`, 'article');
    for (let i = 0; i < times; i += 1) {
      await this.card(name).getByRole('button', { name: `Add ${name}` }).click();
      await this.settled();
    }
  }

  /** Opens the configurator and chooses. Names as they are on the page, extras by key. */
  async configure(key, { size, crust, sauce, cheese, extras = [], remove = [], quantity = 1 } = {}) {
    await this.open(`/p/configure/${key}`, '.ctabar');
    await this.choose({ size, crust, sauce, cheese, extras, remove, quantity });
  }

  async choose({ size, crust, sauce, cheese, extras = [], remove = [], quantity = 1 }) {
    const { page } = this;
    if (size) await this.pick('Size', new RegExp(`^${size}`, 'i'));
    if (crust) await this.pick('crust', crust);
    if (sauce) await this.pick('sauce', sauce);
    if (cheese) await this.pick('cheese', cheese);
    for (const extra of extras) { await page.getByRole('checkbox', { name: new RegExp(`^${extra} `) }).click(); await this.settled(); }
    for (const name of remove) { await page.getByRole('button', { name: `Remove ${name}` }).click(); await this.settled(); }
    for (let i = 1; i < quantity; i += 1) { await page.getByRole('main').getByRole('button', { name: 'Increase quantity' }).click(); await this.settled(); }
  }

  async pick(group, name) {
    const radio = this.page.getByRole('radiogroup', { name: group }).getByRole('radio', { name });
    await radio.click();
    await expect(radio).toBeChecked();
    await this.settled();
  }

  async addToCart() {
    await this.page.getByRole('button', { name: 'Add to cart' }).click();
    await this.page.locator('.ctabar').waitFor({ state: 'detached' });
    await this.settled();
  }

  async openCart() {
    await this.cartButton.click();
    await expect(this.cart).toBeVisible();
    await this.settled();
  }

  line(name) {
    return this.cart.getByRole('listitem').filter({ has: this.page.getByText(name, { exact: true }) }).first();
  }

  async applyCoupon(code) {
    const field = this.cart.getByLabel('Coupon code');
    if (!await field.isVisible()) await this.cart.getByRole('button', { name: /^Replace coupon/ }).click();
    await field.fill(code);
    await this.cart.getByRole('button', { name: 'Apply coupon' }).click();
    await this.settled();
    await expect.poll(async () => await this.cart.locator('.coupon .field-error').isVisible() || !await field.isVisible()).toBe(true);
  }

  /** The carts of the worked examples in the information model. */
  async exampleA() {
    await this.configure('inferno-payload', { size: 'Large' });
    await this.addToCart();
    await this.configure('binary-bbq', { size: 'Large' });
    await this.addToCart();
    await this.import('Mate Compiler Tonic', 2);
  }

  async exampleB(coupon = 'GITHUB_STUDENT') {
    await this.import('The Root Pizza');
    await this.import('Garlic Knot Loop');
    if (!coupon) return;
    await this.openCart();
    await this.applyCoupon(coupon);
    await this.page.keyboard.press('Escape');
  }

  /** The cart of the example pages of the prototype. */
  async prototypeCart({ extras = ['nduja'] } = {}) {
    await this.configure('inferno-payload', { size: 'Large', extras });
    await this.addToCart();
    await this.import('Mate Compiler Tonic');
  }

  async openCheckout() {
    await this.open('/p/checkout', '.co');
  }

  async fillCheckout({ address = DELIVERY, contact = CONTACT } = {}) {
    const fill = async (label, value) => {
      if (value === undefined) return;
      await this.page.getByLabel(label).first().fill(value);
      await this.page.keyboard.press('Tab');
      await this.settled();
    };
    if (address) {
      await fill('ADDRESS_LINE_1', address.line1);
      await fill('ADDRESS_LINE_2', address.line2);
      await fill('ZIP_CODE', address.zip);
      await fill('DELIVERY_NOTES', address.notes);
    }
    await fill('CONTACT_NAME', contact.name);
    await fill('CONTACT_EMAIL', contact.email);
    await fill('CONTACT_PHONE', contact.phone);
  }

  async choosePickup() {
    await this.page.getByRole('radio', { name: /PICKUP/ }).click();
    await expect(this.page.getByText('Mission Kitchen', { exact: false }).first()).toBeVisible();
    await this.settled();
  }

  async chooseCard(lastFour) {
    await this.page.getByRole('radio', { name: new RegExp(lastFour) }).click();
    await this.settled();
  }

  /** From cart to a running payment. */
  async placeOrder({ pickup = false, card, address, contact } = {}) {
    await this.openCheckout();
    if (pickup) await this.choosePickup();
    await this.fillCheckout({ address: pickup ? null : address || DELIVERY, contact: contact || CONTACT });
    if (card) await this.chooseCard(card);
    await this.executeOrder.click();
    await this.page.waitForURL(/\/p\/pay\//);
  }

  async confirmed() {
    await expect(this.page.getByText('DEPLOYMENT SUCCESSFUL // 200 OK')).toBeVisible({ timeout: 20_000 });
  }

  /** Places and pays an order, opens its tracking page and returns its number and token. */
  async trackNewOrder(options) {
    await this.placeOrder(options);
    await this.confirmed();
    await this.page.getByText('MONITOR PIPELINE').click();
    await this.page.waitForURL(/\/p\/track\//);
    await this.page.locator('.trk').waitFor();
    return this.order();
  }

  async order() {
    const number = (await this.page.locator('.trk').innerText()).match(/MX-\d+/)[0];
    return { number, token: this.page.url().split('/').pop() };
  }

  /** Waits for a status on the tracking page, by the label of its badge. */
  async expectStatus(label, timeout = 60_000) {
    await expect(this.page.locator('.trk-head .badge').first()).toContainText(label, { timeout });
  }

  async lookUp(number, email) {
    await this.open('/p/lookup', 'main form, main .field');
    await this.page.getByLabel('ORDER_NUMBER').fill(number);
    await this.page.getByLabel('CONTACT_EMAIL').fill(email);
    await this.page.locator('main .btn-lg').click();
  }
}

module.exports = { Shop, DELIVERY, CONTACT, PROTOTYPE_DELIVERY };

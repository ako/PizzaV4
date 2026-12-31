const { test, expect, expectLikePrototype, phone, desktop, tablet } = require('../../support/test');
const { query } = require('../../support/server');

test.describe('US-166 Order detail and receipt (git show <hash>)', () => {
  const open = async (page, shop, number, email) => {
    await shop.lookUp(number, email);
    await page.waitForURL(/\/p\/track\//);
    await page.getByRole('link', { name: /receipt/i }).or(page.getByRole('button', { name: /receipt/i })).first().click();
    await page.waitForURL(/\/p\/order\//);
    await expect(page.getByRole('main')).toContainText(number);
    await shop.settled();
  };

  for (const { width, height } of [desktop, tablet, phone]) {
    test(`a delivered order looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await open(page, shop, 'MX-1014', 'jordan.lee@example.com');
      await expectLikePrototype(page, 'receipt-completed', width);
    });
  }
  for (const { width, height } of [desktop, phone]) {
    test(`a cancelled order looks like the prototype at ${width} px`, async ({ page, shop }) => {
      await page.setViewportSize({ width, height });
      await open(page, shop, 'MX-1009', 'jordan.lee@example.com');
      await expectLikePrototype(page, 'receipt-cancelled', width);
    });
  }

  test('shows what was ordered, paid and delivered', async ({ page, shop }) => {
    await open(page, shop, 'MX-1014', 'jordan.lee@example.com');
    const main = page.getByRole('main');
    for (const text of ['e0ed6e6', 'Inferno Payload', 'Binary BBQ', 'Mate Compiler Tonic', 'Large 14"', 'Neapolitan Core', '$55.50', 'free from $40.00', '8.625', '$4.79', '$8.33', '$68.62', '500 Howard Street', 'txn_sim_645744b6b16a']) await expect(main).toContainText(text);
    await expect(page.getByRole('button', { name: /order again|re-?order/i })).toHaveCount(0);
  });

  test('a cancelled order shows the reason and the refund', async ({ page, shop }) => {
    await open(page, shop, 'MX-1023', 'tom.becker@example.com');
    const main = page.getByRole('main');
    await expect(main).toContainText(/You cancelled|Cancelled by customer/);
    await expect(main).toContainText('$26.87');
    await expect(main).toContainText(/rfd_sim_[0-9a-f]+/);
  });

  test('an order of someone else is a page that does not exist', async ({ page, shop }) => {
    await shop.open('/p/order/MX-1014', '.err-page');
    await expect(page).toHaveURL(/\/p\/not-found$/);
    await expect(page.getByRole('main')).toContainText('CRUST_NOT_FOUND');
  });

  test('the names and prices of an order are copies', async () => {
    const [line] = query(`SELECT l.UnitPrice AS price, l.ProductName AS name FROM Orders.OrderLine AS l INNER JOIN l/Orders.OrderLine_CustomerOrder/Orders.CustomerOrder AS o WHERE o.OrderNumber = 1014 AND l.SortOrder = 1`);
    expect(line).toMatchObject({ name: 'Inferno Payload' });
    expect(Number(line.price)).toBe(22.5);
  });
});

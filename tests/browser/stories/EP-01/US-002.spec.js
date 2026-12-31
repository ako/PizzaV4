const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-002 Project Explorer sidebar (desktop)', () => {
  test('lists the files of the shop and opens them', async ({ page, shop }) => {
    await shop.open('/');
    const explorer = page.getByRole('complementary', { name: 'Project Explorer' });
    expect((await explorer.boundingBox()).width).toBe(256);
    await expect(explorer).toContainText('src/pizza-mxdev/');
    await expect(explorer.getByRole('link', { name: /\.(json|yml|env|md)$/ })).toHaveText(['pizzas.json', 'sides.yml', 'drinks.env', 'desserts.md']);
    await expect(explorer.getByText('Active_Deployments', { exact: false })).toHaveCount(0);
    await expect(explorer.getByText(/logs|settings|account/i)).toHaveCount(0);
    await explorer.getByRole('link', { name: 'drinks.env' }).click();
    await expect(page.getByRole('tab', { name: /drinks\.env/ })).toHaveAttribute('aria-selected', 'true');
    await explorer.getByRole('link', { name: 'New Branch' }).click();
    await expect(page.getByRole('tab', { name: /pizzas\.json/ })).toHaveAttribute('aria-selected', 'true');
    await explorer.getByRole('link', { name: 'Root' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Architect Your Perfect Crust');
  });

  test('shows the latest order of the session', async ({ page, shop }) => {
    await shop.import('The Root Pizza');
    const { number } = await shop.trackNewOrder({ pickup: true });
    await shop.open('/p/menu');
    const entry = page.getByRole('complementary', { name: 'Project Explorer' }).getByRole('link', { name: 'Active_Deployments' });
    await expect(entry).toHaveAttribute('title', new RegExp(`^My last order: ${number} [A-Z_]+$`));
    await entry.click();
    await expect(page).toHaveURL(/\/p\/track\//);
  });

  test('is not there on a tablet and a phone', async ({ page, shop }) => {
    await page.setViewportSize(tablet);
    await shop.open('/');
    await expect(page.getByRole('complementary', { name: 'Project Explorer' })).toBeHidden();
    await page.setViewportSize(phone);
    await expect(page.getByRole('complementary', { name: 'Project Explorer' })).toBeHidden();
  });
});

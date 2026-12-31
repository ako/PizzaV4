const { test, expect, expectLikePrototype, phone, tablet, desktop } = require('../../support/test');

test.describe('US-048 Live manifest.json preview', () => {
  test('always shows the current configuration', async ({ page, shop }) => {
    await shop.open('/p/configure/inferno-payload', '.ctabar');
    const manifest = async () => JSON.parse(await page.getByLabel('Live summary of this pizza as JSON').innerText());
    expect(Object.keys(await manifest())).toEqual(['module', 'version', 'size', 'core_kernel', 'base_layer', 'cheese_driver', 'dependencies', 'unlinked', 'instances', 'unit_price', 'allergens', 'vegetarian', 'vegan']);
    await shop.choose({ size: 'Large', extras: ['cherry_tomatoes'], quantity: 2 });
    await expect.poll(manifest).toMatchObject({ module: 'inferno-payload', size: 'LARGE', dependencies: ['cherry_tomatoes'], instances: 2, unit_price: 25 });
  });
});

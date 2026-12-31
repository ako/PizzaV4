// Browser tests for Git Pizza MxDev. They need the running app (see README.md).
const { defineConfig } = require('playwright/test');

module.exports = defineConfig({
  testDir: '.',
  testMatch: ['stories/**/*.spec.js', 'journeys/*.spec.js', 'quality/*.spec.js'],
  globalSetup: './support/global-setup.js',
  outputDir: './results',
  // A runtime without a licence serves six visitors at a time; every test gives its session back.
  workers: 3,
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['json', { outputFile: 'results/results.json' }]],
  use: {
    baseURL: process.env.APP_URL || 'http://127.0.0.1:8080',
    timezoneId: 'America/Los_Angeles',
    locale: 'en-US',
    viewport: { width: 1440, height: 900 },
    contextOptions: { reducedMotion: 'reduce' },
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    screenshot: 'only-on-failure',
  },
});

const { defineConfig } = require('@playwright/test');

const baseURL = 'http://127.0.0.1:4471/';
module.exports = defineConfig({
  testDir: './tests/e2e',
  forbidOnly: true,
  workers: 1,
  timeout: 20000,
  reporter: [['list'], ['./tests/reporters/status.cjs'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    channel: process.env.PW_CHANNEL || 'chrome',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: process.env.GSPR_ISOLATED ? [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ] : [{ name: "single-window" }],
  webServer: {
    command: 'python3 -m http.server 4471 --bind 127.0.0.1 --directory dist',
    url: baseURL,
    reuseExistingServer: false,
    stderr: 'ignore',
  },
});

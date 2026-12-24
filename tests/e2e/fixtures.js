const { test: base, expect } = require('@playwright/test');
const { LoginPage } = require('./pages/login');

const test = base.extend({
  screenMode: ['project', { option: true }],
  loginWindow: [async ({ browser }, use) => {
    if (process.env.GSPR_ISOLATED) return use(null);
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      let cases = 0;
      await use({ page, session, count: () => ++cases });
      console.log('Login cases in this Chrome window:', cases);
    } finally {
      await context.close();
    }
  }, { scope: 'worker' }],

  page: async ({ loginWindow, screenMode, context, baseURL }, use) => {
    if (!loginWindow || screenMode === 'project') return use(await context.newPage());
    const { page, session } = loginWindow;
    const mobile = screenMode === 'mobile';
    const size = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    await page.setViewportSize(size);
    await session.send('Emulation.setDeviceMetricsOverride', { ...size, mobile, deviceScaleFactor: 1 });
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    loginWindow.count();
    try {
      await use(page);
    } finally {
      if (!page.isClosed()) {
        if (new URL(page.url()).origin === new URL(baseURL).origin) {
          await page.evaluate(() => sessionStorage.clear());
        }
        await page.goto('about:blank');
        await page.context().clearCookies();
        await session.send('Storage.clearDataForOrigin', { origin: new URL(baseURL).origin, storageTypes: 'all' });
      }
    }
  },

  login: async ({ page, baseURL }, use) => {
    const login = new LoginPage(page);
    await login.open(baseURL);
    await use(login);
  },
});

module.exports = { test, expect };

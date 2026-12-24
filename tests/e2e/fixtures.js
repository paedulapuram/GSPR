const { test: base, expect } = require('@playwright/test');
const { LoginPage } = require('./pages/login');

const test = base.extend({
  login: async ({ page }, use) => {
    const login = new LoginPage(page);
    await login.open();
    await use(login);
  },
});

module.exports = { test, expect };

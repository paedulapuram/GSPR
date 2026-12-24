const { test, expect } = require('./fixtures');

function loginCases() {
  test('valid credentials open overview and survive reload', async ({ login, page }) => {
    await login.signIn();
    await expect(login.overview).toBeVisible();
    await page.reload();
    await expect(login.overview).toBeVisible();
  });

  test('valid credentials open overview with Enter', async ({ login }) => {
    await login.username.fill('admin');
    await login.password.fill('admin');
    await login.password.press('Enter');
    await expect(login.overview).toBeVisible();
  });

  if (!process.env.GSPR_FULL_LOGIN) return;

  test('fields are editable and password is masked', async ({ login }) => {
    await expect(login.username).toBeEditable();
    await expect(login.password).toBeEditable();
    await expect(login.password).toHaveAttribute('type', 'password');
    await expect(login.submit).toBeEnabled();
    await expect(login.overview).toHaveCount(0);
  });

  for (const [name, user, password, missing] of [
    ['both fields blank', '', '', 'username'],
    ['missing username', '', 'admin', 'username'],
    ['missing password', 'admin', '', 'password'],
  ]) {
    test(name, async ({ login }) => {
      await login.signIn(user, password);
      await expect(login[missing]).toHaveJSProperty('required', true);
      await expect(login[missing]).toBeFocused();
      await expect(login.overview).toHaveCount(0);
    });
  }

  for (const [field, user, password] of [
    ['username', 'wrong', 'admin'],
    ['password', 'admin', 'wrong'],
  ]) {
    test('rejects incorrect ' + field, async ({ login }) => {
      await login.signIn(user, password);
      await expect(login.error).toHaveText('Username or password is incorrect.');
      await expect(login.overview).toHaveCount(0);
    });
  }

  test('Enter submits corrected credentials', async ({ login }) => {
    await login.signIn('admin', 'wrong');
    await expect(login.error).toBeVisible();
    await login.password.fill('admin');
    await login.password.press('Enter');
    await expect(login.overview).toBeVisible();
  });

  test('sign out clears the session', async ({ login, page }) => {
    await login.signIn();
    await page.getByRole('button', { name: 'Sign out' }).click({ timeout: 4000 });
    await expect(login.submit).toBeVisible();
    await page.reload();
    await expect(login.username).toBeVisible();
    await expect(login.overview).toHaveCount(0);
  });
}

const modes = process.env.GSPR_ISOLATED ? ['project'] : ['desktop', 'mobile'];
for (const mode of modes) {
  test.describe('Login @smoke ' + mode, () => {
    test.use({ screenMode: mode });
    loginCases();
  });
}

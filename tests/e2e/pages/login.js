class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByLabel('Username', { exact: true });
    this.password = page.getByLabel('Password', { exact: true });
    this.submit = page.getByRole('button', { name: 'Sign in' });
    this.error = page.locator('#loginerror');
    this.overview = page.getByRole('heading', { name: 'Room overview' });
  }

  async open(baseURL) {
    await this.page.goto(baseURL || './');
  }

  async signIn(username = 'admin', password = 'admin') {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}

module.exports = { LoginPage };

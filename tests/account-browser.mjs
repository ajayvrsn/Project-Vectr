import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

// Isolate even the preview messages from a developer's own inbox.
const root = mkdtempSync(join(tmpdir(), 'vectr-browser-'));
const origin = 'http://127.0.0.1:3196';
const inbox = join(root, 'data/mail-preview');
const address = 'avery@example.org';
const password = 'a local test password';
const errors = [];
let server;
let browser;
async function link(kind, recipient = address) {
  for (let i = 0; i < 60; i++) {
    for (const file of readdirSync(inbox)) {
      const lines = readFileSync(join(inbox, file), 'utf8').split('\n');
      if (!lines.includes('To: ' + recipient)) continue;
      const url = lines.find(line => line.startsWith(origin + '/#' + kind + '='));
      if (url) return url;
    }
    await delay(100);
  }
  throw Error('No ' + kind + ' email in preview inbox');
}
async function open(width, height, url = origin) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 500 });
  context.setDefaultTimeout(15000);
  context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
  const page = await context.newPage();
  await page.goto(url);
  return page;
}
const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).waitFor();
async function screenshot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'data/screens/account-' + name + '.png' });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
async function signIn(page, value) {
  await page.locator('[name=email]').fill(address);
  await page.locator('[name=password]').fill(value);
  await click(page, 'Sign in');
}

try {
  mkdirSync(inbox, { recursive: true });
  cpSync('dist', join(root, 'dist'), { recursive: true });
  server = spawn(process.execPath, [resolve('dist/server.cjs')], {
    cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, NODE_ENV: 'test', MAIL_MODE: 'preview', VECTR_DB: ':memory:',
      REGISTRATION_MODE: 'beta', BETA_EMAILS: 'pilot@example.org, AVERY@example.org',
      HOST: '127.0.0.1', PORT: '3196', SECURE_COOKIES: 'false' }
  });
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw Error('Preview server failed'); })]);
  browser = await chromium.launch();
  const desktop = await open(1440, 900);
  await heading(desktop, 'Sign in to Vectr');
  await desktop.getByText('Private beta', { exact: true }).waitFor();
  await screenshot(desktop, 'sign-in');
  await click(desktop, 'Create account');
  await desktop.locator('[name=name]').fill('Avery');
  await desktop.locator('[name=email]').fill(address);
  await desktop.locator('[name=password]').fill(password);
  await click(desktop, 'Create account');
  await heading(desktop, 'Verify your email');
  await screenshot(desktop, 'waiting');
  await click(desktop, 'Resend email');
  await desktop.getByRole('alert').getByText(/one minute/).waitFor();

  const verify = await link('verify');
  const phone = await open(390, 844, verify);
  await signIn(phone, password);
  await heading(phone, 'Confirm your email');
  assert.equal(new URL(phone.url()).hash, '');
  await screenshot(phone, 'verify');
  await click(phone, 'Verify email');
  await heading(phone, 'Create your first project');
  await desktop.evaluate(() => window.dispatchEvent(new Event('focus')));
  await heading(desktop, 'Create your first project');

  await click(desktop, 'Create project');
  await desktop.getByLabel('Project name').fill('Pilot team');
  await desktop.locator('dialog button[type=submit]').click();
  await click(desktop, 'Members');
  await desktop.getByText(/New users need beta approval/).waitFor();
  await click(desktop, 'Create invite link');
  const invite = await open(360, 800, await desktop.getByLabel('Invite link').inputValue());
  const before = readdirSync(inbox);
  await invite.getByText(/New accounts need beta approval/).waitFor();
  await click(invite, 'Create account');
  await invite.locator('[name=name]').fill('Sam');
  await invite.locator('[name=email]').fill('sam@example.org');
  await invite.locator('[name=password]').fill(password);
  await click(invite, 'Create account');
  await invite.getByRole('alert').getByText(/approved beta email/).waitFor();
  assert.equal(await invite.locator('[name=name]').inputValue(), 'Sam');
  assert.deepEqual(readdirSync(inbox), before);
  await screenshot(invite, 'beta-denied');
  await invite.locator('[name=email]').fill('pilot@example.org');
  await click(invite, 'Create account');
  await invite.getByText(/reopen your invitation/).waitFor();
  const confirmation = await invite.context().newPage();
  await confirmation.goto(await link('verify', 'pilot@example.org'));
  await click(confirmation, 'Verify email');
  await heading(confirmation, 'Create your first project');
  await confirmation.close();
  await invite.evaluate(() => window.dispatchEvent(new Event('focus')));
  await click(invite, 'Join project');
  await heading(invite, 'Pilot team');

  await click(phone, 'Account menu');
  await phone.getByText('Email verified').waitFor();
  await click(phone, 'Sign out');
  await phone.getByText('Private beta', { exact: true }).waitFor();
  await click(phone, 'Forgot password?');
  await phone.locator('[name=email]').fill(address);
  await screenshot(phone, 'forgot');
  await click(phone, 'Send reset link');
  await heading(phone, 'Check your email');
  const reset = await link('reset');
  await phone.goto(reset);
  await heading(phone, 'Set a new password');
  assert.equal(new URL(phone.url()).hash, '');
  await screenshot(phone, 'reset');
  const next = 'replacement password';
  await phone.locator('[name=password]').fill(next);
  await phone.locator('[name=confirm]').fill(password);
  await click(phone, 'Save new password');
  await phone.getByRole('alert').waitFor();
  await phone.locator('[name=confirm]').fill(next);
  await click(phone, 'Save new password');
  await heading(phone, 'Password changed');
  await desktop.reload();
  await heading(desktop, 'Sign in to Vectr');
  await click(phone, 'Sign in');
  await signIn(phone, next);
  await heading(phone, 'Pilot team');
  assert.deepEqual(errors, []);
  console.log('Private beta signup, verification and recovery passed in desktop and phone contexts');
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    const stopped = once(server, 'exit');
    server.kill();
    await stopped;
  }
  rmSync(root, { recursive: true, force: true });
}

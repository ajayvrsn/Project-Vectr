import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import express from 'express';
import { chromium } from 'playwright';

// Default to the local build. Pass the Pages URL to check the published copy.
let server;
let url = process.argv[2];
if (!url) {
  const base = '/Project-Vectr/';
  server = express().use(base, express.static('dist-demo')).listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + base;
}
const errors = [];
const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
const text = (page, value) => page.getByText(value, { exact: true }).first().waitFor();

let browser;
let page;
async function open(width, height, hash = '') {
  const p = page = await browser.newPage({ viewport: { width, height }, hasTouch: width <= 400 });
  p.setDefaultTimeout(server ? 8000 : 30000);
  p.on('pageerror', err => errors.push(err.message));
  p.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
  await p.route('**/*', route => {
    const req = route.request();
    const target = req.url().split('#')[0];
    if (req.method() === 'GET' && (target === url || target.startsWith(url + 'assets/'))) return route.continue();
    errors.push(req.method() + ' ' + target);
    return route.abort();
  });
  await p.goto(url + hash);
  await text(p, '2 of 8 issues done');
  assert.equal(await p.locator('[data-card]').count(), 8);
  assert.equal(await p.locator('.board-guide').count(), 0);
  return p;
}

async function screenshot(p, name) {
  await p.evaluate(() => document.fonts.ready);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
  await p.screenshot({ path: 'data/screens/demo-' + name + '.png', animations: 'disabled' });
}

try {
  browser = await chromium.launch();
  mkdirSync('data/screens', { recursive: true });
  const p = await open(1366, 820, '#invite=ignored');
  await screenshot(p, 'board');
  assert.equal(await p.getByRole('dialog').count(), 0);
  assert.equal(await p.getByText('API explorer').count(), 0);
  await click(p, 'Fix offline map tiles');
  assert.equal(await p.getByRole('button', { name: 'Copy issue link' }).count(), 0);
  assert.equal(p.url(), url + '#invite=ignored');
  await p.getByLabel('Comment', { exact: true }).fill('Ready for a field test');
  await click(p, 'Save Comment');
  await text(p, 'Ready for a field test');
  await p.getByLabel('HTTPS link').fill('https://example.org/route');
  await click(p, 'Add link');
  await text(p, 'example.org');
  await click(p, 'Close issue');
  await p.locator('[data-card="MAP-112"]').dragTo(p.locator('[data-stage="DONE"]'));
  await text(p, '3 of 8 issues done');
  await click(p, 'Reports');
  await text(p, '11/27 points');
  await click(p, 'My Work');
  await text(p, 'Sync photos over Wi-Fi');
  await p.getByLabel('Status for NOTE-101').selectOption('DONE');
  await p.getByRole('button', { name: /^Done / }).click();
  await text(p, 'Sync photos over Wi-Fi');
  await click(p, 'Members');
  assert.equal(await p.getByText('Create invite link').count(), 0);
  await click(p, 'Account menu');
  assert.equal(await p.getByText('Sign out').count(), 0);
  await click(p, 'Account menu');
  await click(p, 'Board');
  await click(p, 'Add issue');
  await p.getByLabel('Summary').fill('My map experiment');
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'My map experiment');
  await p.reload();
  await text(p, '3 of 9 issues done');
  await click(p, 'My map experiment');
  const key = await p.getByRole('dialog').getAttribute('aria-label');
  p.once('dialog', prompt => prompt.accept());
  await click(p, 'Move issue to Trash');
  await text(p, '3 of 8 issues done');
  await click(p, 'Trash');
  await click(p, 'Restore ' + key);
  await text(p, 'Trash is empty');
  await click(p, 'Board');
  await text(p, '3 of 9 issues done');
  await click(p, 'Fix offline map tiles');
  await text(p, 'Ready for a field test');
  await click(p, 'Close issue');
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  assert.deepEqual(await p.context().cookies(), []);

  const phone = await open(390, 844, '#reset=ignored');
  await click(phone, 'Dark mode');
  await click(phone, 'Quick search');
  const palette = phone.getByRole('dialog', { name: 'Quick search' });
  await palette.getByRole('combobox').fill('NOTE-101');
  await palette.getByRole('option', { name: /Sync photos/ }).waitFor();
  await screenshot(phone, 'quick-search');
  await palette.getByRole('option', { name: /Sync photos/ }).click();
  await click(phone, 'Close issue');
  await click(phone, 'Toggle navigation');
  await click(phone, 'My Work');
  await text(phone, 'Sync photos over Wi-Fi');
  await screenshot(phone, 'phone');
  await phone.setViewportSize({ width: 320, height: 740 });
  await screenshot(phone, 'small');
  await phone.getByLabel('Status for MAP-112').selectOption('DONE');
  await text(phone, '4 open · 6 done');

  page = p;
  await click(p, 'Reset demo');
  await click(p, 'Cancel');
  await text(p, 'My map experiment');
  await click(p, 'Reset demo');
  await Promise.all([p.waitForEvent('load'), click(p.getByRole('dialog'), 'Reset demo')]);
  await text(p, '2 of 8 issues done');
  assert.equal(await p.getByText('My map experiment').count(), 0);
  await text(phone, '4 open · 6 done');
  assert.deepEqual(errors, []);
  console.log('Demo passed on desktop and phone with independent edits, reload, reset and no API traffic.');
} catch (err) {
  if (page) {
    console.error((await page.locator('body').innerText()).slice(0, 1400), errors);
    await page.screenshot({ path: 'data/screens/demo-failure.png' });
  }
  throw err;
} finally {
  await browser?.close();
  server?.close();
}

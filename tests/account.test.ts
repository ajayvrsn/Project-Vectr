import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test, type TestContext } from 'node:test';
import express from 'express';
import { openDatabase } from '../server/db';
import { createApi } from '../server/api';
import { configureMail, type AccountMail, type MailMessage } from '../server/mail';

const credentials = { name: 'Avery', email: 'avery@example.org', password: 'original password' };
const replacement = 'new and different password';

async function setup(t: TestContext) {
  const db = openDatabase(':memory:');
  const messages: MailMessage[] = [];
  const mail: AccountMail = {
    mode: 'smtp', origin: 'https://vectr.example.org',
    async send(message) { messages.push(message); }
  };
  const server = express().use(express.json()).use(createApi(db, mail)).listen(0, '127.0.0.1');
  t.after(() => { server.close(); db.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const origin = 'http://127.0.0.1:' + address.port;
  async function request(path: string, data?: object, cookie = '') {
    const res = await fetch(origin + path, {
      method: data ? 'POST' : 'GET', body: JSON.stringify(data),
      headers: { cookie, 'Content-Type': 'application/json', 'X-Forwarded-Host': 'ignored.example.org' }
    });
    return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
  }
  function token(purpose: 'verify' | 'reset', index = messages.length - 1) {
    const url = messages[index].text.split('\n').find(line => line.startsWith(mail.origin + '/#' + purpose + '='));
    assert.ok(url);
    const value = url.split('=')[1];
    assert.match(value, /^[0-9a-f]{64}$/);
    assert.equal(db.prepare('SELECT 1 FROM account_tokens WHERE digest=?').get(value), undefined);
    return value;
  }
  const owner = await request('/auth/register', credentials);
  assert.equal(owner.status, 201);
  assert.equal(owner.body.user.emailVerified, false);
  assert.equal(messages[0].to, credentials.email);
  return { db, request, messages, token, owner, mail };
}

test('email verification is account-bound, revocable and required by workspace APIs', async t => {
  const { request, db, messages, token, owner } = await setup(t);
  const initial = token('verify');
  assert.equal((await request('/projects', undefined, owner.cookie)).status, 403);
  assert.equal((await request('/projects', { name: 'My project', key: 'ONE' }, owner.cookie)).status, 403);
  assert.equal((await request('/auth/verify-email', { token: initial })).status, 401);
  const other = await request('/auth/register', { ...credentials, email: 'other@example.org' });
  assert.equal((await request('/auth/verify-email', { token: initial }, other.cookie)).status, 400);
  assert.equal((await request('/auth/resend-verification', {}, owner.cookie)).status, 429);
  assert.equal(messages.length, 2);
  db.prepare('UPDATE account_tokens SET issued=issued-61000 WHERE user_id=?').run(owner.body.user.id);
  assert.equal((await request('/auth/resend-verification', {}, owner.cookie)).status, 200);
  const fresh = token('verify');
  assert.notEqual(fresh, initial);
  assert.equal((await request('/auth/verify-email', { token: initial }, owner.cookie)).status, 400);
  assert.equal((await request('/auth/reset-password', { token: fresh, password: replacement })).status, 400);
  assert.equal((await request('/auth/verify-email', { token: fresh }, owner.cookie)).body.user.emailVerified, true);
  assert.equal((await request('/auth/verify-email', { token: fresh }, owner.cookie)).status, 400);
  assert.equal((await request('/projects', undefined, owner.cookie)).status, 200);
  assert.equal((await request('/auth/login', credentials)).body.user.emailVerified, true);
  assert.equal(messages.length, 3);
  db.exec('UPDATE account_tokens SET expires=0');
  assert.equal((await request('/auth/verify-email', { token: token('verify', 1) }, other.cookie)).status, 400);
});

test('reset requests mask missing accounts, throttle repeats and reject expired or replaced links', async t => {
  const { db, request, messages, token, owner } = await setup(t);
  const forgot = (email: string) => request('/auth/forgot-password', { email });
  const missing = await forgot('missing@example.org');
  assert.equal(missing.status, 202);
  assert.equal(messages.length, 1);
  assert.deepEqual(await forgot(' AVERY@EXAMPLE.ORG '), missing);
  const first = token('reset');
  assert.deepEqual(await forgot(credentials.email), missing);
  assert.equal(messages.length, 2);
  db.exec("UPDATE account_tokens SET issued=issued-61000 WHERE purpose='reset'");
  await forgot(credentials.email);
  const latest = token('reset');
  assert.notEqual(first, latest);
  assert.equal((await request('/auth/verify-email', { token: latest }, owner.cookie)).status, 400);
  assert.equal((await request('/auth/reset-password', { token: first, password: replacement })).status, 400);
  db.exec("UPDATE account_tokens SET expires=0 WHERE purpose='reset'");
  assert.equal((await request('/auth/reset-password', { token: latest, password: replacement })).status, 400);
  assert.equal((await request('/auth/me', undefined, owner.cookie)).status, 200);
});

test('only one concurrent reset succeeds and it invalidates old passwords, links and sessions', async t => {
  const { request, messages, token, owner, db } = await setup(t);
  const second = await request('/auth/login', credentials);
  const other = await request('/auth/register', { ...credentials, email: 'other@example.org' });
  await request('/auth/forgot-password', { email: credentials.email });
  const reset = token('reset');
  const change = (password: string) => request('/auth/reset-password', { token: reset, password });
  assert.equal((await change('short')).status, 400);
  const results = await Promise.all([change(replacement), change(replacement)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  assert.equal((await change(replacement)).status, 400);
  assert.equal((await request('/auth/me', undefined, owner.cookie)).status, 401);
  assert.equal((await request('/auth/me', undefined, second.cookie)).status, 401);
  assert.equal((await request('/auth/me', undefined, other.cookie)).status, 200);
  assert.equal((await request('/auth/login', credentials)).status, 401);
  const login = await request('/auth/login', { ...credentials, password: replacement });
  assert.equal(login.body.user.emailVerified, true);
  assert.equal((await request('/projects', undefined, login.cookie)).status, 200);
  assert.equal(db.prepare('SELECT 1 FROM account_tokens WHERE user_id=?').get(owner.body.user.id), undefined);
  assert.match(messages.at(-1).subject, /password changed/);
  assert.ok(!messages.at(-1).text.includes(replacement));
});

test('mail defaults to off and fails closed for invalid hosted and preview configurations', () => {
  assert.equal(configureMail('127.0.0.1', 3000, {}), undefined);
  assert.throws(() => configureMail('0.0.0.0', 3000, { MAIL_MODE: 'preview' }));
  assert.throws(() => configureMail('127.0.0.1', 3000, { MAIL_MODE: 'preview', NODE_ENV: 'production' }));
  assert.throws(() => configureMail('0.0.0.0', 3000, { MAIL_MODE: 'smtp' }));
  const env = {
    MAIL_MODE: 'smtp', SECURE_COOKIES: 'true', APP_ORIGIN: 'https://example.org',
    SMTP_HOST: 'smtp.example.org', SMTP_USER: 'user', SMTP_PASS: 'test only', MAIL_FROM: 'no-reply@example.org'
  };
  assert.throws(() => configureMail('0.0.0.0', 3000, { ...env, APP_ORIGIN: 'http://example.org' }));
  assert.equal(configureMail('0.0.0.0', 3000, env).origin, env.APP_ORIGIN);
});

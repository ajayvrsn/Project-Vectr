import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test, type TestContext } from 'node:test';
import express from 'express';
import { openDatabase } from '../server/db';
import { createApi } from '../server/api';
import { configureRegistration } from '../server/auth';
import { configureMail, type AccountMail, type MailMessage } from '../server/mail';

const credentials = { name: 'Avery', email: 'avery@example.org', password: 'original password' };
const replacement = 'new and different password';

async function setup(t: TestContext, betaEmails?: ReadonlySet<string>) {
  const db = openDatabase(':memory:');
  const messages: MailMessage[] = [];
  const mail: AccountMail = {
    mode: 'smtp', origin: 'https://vectr.example.org',
    async send(message) { messages.push(message); }
  };
  const server = express().use(express.json()).use(createApi(db, mail, betaEmails)).listen(0, '127.0.0.1');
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
  assert.equal(owner.body.privateBeta, !!betaEmails);
  assert.equal(owner.body.user.emailVerified, false);
  assert.equal(messages[0].to, credentials.email);
  return { db, request, messages, token, owner, mail };
}

test('registration defaults to open and rejects incomplete or inconsistent beta settings', t => {
  assert.equal(configureRegistration({}), undefined);
  assert.equal(configureRegistration({ REGISTRATION_MODE: 'open', BETA_EMAILS: '' }), undefined);
  assert.throws(() => configureRegistration({ REGISTRATION_MODE: 'betaa' }), /REGISTRATION_MODE/);
  assert.throws(() => configureRegistration({ BETA_EMAILS: credentials.email }), /REGISTRATION_MODE/);
  const beta = { REGISTRATION_MODE: 'beta' };
  for (const list of [undefined, '  ', 'bad', '*@example.org', credentials.email + ',', credentials.email + ',bad']) {
    assert.throws(() => configureRegistration({ ...beta, BETA_EMAILS: list }), (err: Error) =>
      err.message.includes('BETA_EMAILS') && !err.message.includes(credentials.email));
  }
  const emails = configureRegistration({ ...beta, BETA_EMAILS: ' Avery@Example.org, avery@example.org ' });
  assert.deepEqual([...emails], [credentials.email]);
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  assert.throws(() => createApi(db, undefined, emails), /MAIL_MODE/);
});

test('private beta limits new accounts to exact email matches, even with a project invite', async t => {
  const emails = configureRegistration({ REGISTRATION_MODE: 'beta', BETA_EMAILS: 'avery@example.org, River@Example.org' });
  const { db, request, messages, token, owner } = await setup(t, emails);
  assert.deepEqual((await request('/auth/session')).body, { user: null, privateBeta: true, mailMode: 'smtp' });
  await request('/auth/verify-email', { token: token('verify') }, owner.cookie);
  const { body: { project } } = await request('/projects', { name: 'Pilot', key: 'PILOT' }, owner.cookie);
  const invite = await request('/projects/' + project.id + '/invite', {}, owner.cookie);
  for (const email of ['other@example.org', 'river+other@example.org', 'river@example.org.test']) {
    const blocked = await request('/auth/register', { ...credentials, email, token: invite.body.token, privateBeta: false });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.cookie, undefined);
    assert.match(blocked.body.error, /approved beta email/);
  }
  assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 1);
  assert.equal(messages.length, 1);
  const guest = await request('/auth/register', { ...credentials, email: ' RIVER@example.org ' });
  assert.equal(guest.status, 201);
  assert.equal(messages[1].to, 'river@example.org');
  assert.equal((await request('/join', { token: invite.body.token }, guest.cookie)).status, 403);
  await request('/auth/verify-email', { token: token('verify') }, guest.cookie);
  assert.equal((await request('/join', { token: invite.body.token }, guest.cookie)).status, 200);
});

test('existing users outside the beta list can verify, sign in and recover their account', async t => {
  const emails = new Set([credentials.email, 'river@example.org']);
  const { request, token, owner } = await setup(t, emails);
  emails.delete(credentials.email);
  assert.equal((await request('/auth/register', credentials)).status, 403);
  assert.equal((await request('/auth/verify-email', { token: token('verify') }, owner.cookie)).status, 200);
  assert.equal((await request('/projects', undefined, owner.cookie)).status, 200);
  assert.equal((await request('/auth/login', credentials)).status, 200);
  await request('/auth/forgot-password', { email: credentials.email });
  const reset = await request('/auth/reset-password', { token: token('reset'), password: replacement });
  assert.equal(reset.status, 200);
  const login = await request('/auth/login', { ...credentials, password: replacement });
  assert.equal(login.status, 200);
  assert.equal(login.body.privateBeta, true);
});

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

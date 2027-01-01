import { randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router, type Request } from 'express';
import { z } from 'zod';
import type { Account, User } from '../src/types';
import { transaction } from './db.js';
import { accountLinks, deliver, digest, secret } from './accountLinks.js';
import type { AccountMail } from './mail.js';

const lifetime = 7 * 86400000;

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => err ? reject(err) : resolve(key));
  });
}

export function profile(row: Record<string, unknown>, includeEmail = false): User {
  const name = String(row.name);
  const initial = name.match(/[a-z0-9]/i)?.[0].toUpperCase() || '•';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#27272a"/><text x="20" y="27" text-anchor="middle" fill="#ccff00" font-family="sans-serif" font-size="20">${initial}</text></svg>`;
  return { id: String(row.id), name, email: includeEmail ? String(row.email) : '',
    avatar: 'data:image/svg+xml,' + encodeURIComponent(svg), role: 'DEVELOPER', department: '' };
}

const emailAddress = z.string().trim().toLowerCase().email().max(254);

export function configureRegistration(env = process.env): ReadonlySet<string> | undefined {
  const mode = env.REGISTRATION_MODE ?? 'open';
  const list = env.BETA_EMAILS?.trim();
  if (mode === 'open') {
    if (list) throw Error('Set REGISTRATION_MODE=beta to use BETA_EMAILS or clear BETA_EMAILS.');
    return;
  }
  if (mode !== 'beta') throw Error('REGISTRATION_MODE must be open or beta.');
  const parsed = z.array(emailAddress).min(1).safeParse(list?.split(','));
  // Validation details may contain personal email addresses.
  if (!parsed.success) throw Error('BETA_EMAILS must contain one or more comma-separated email addresses.');
  return new Set(parsed.data);
}

const credentials = z.object({
  email: emailAddress,
  password: z.string().min(12).max(256).refine(value => !!value.trim())
});
const registration = credentials.extend({ name: z.string().trim().min(1).max(80) });

async function passwordHash(password: string) {
  const salt = secret();
  return salt + ':' + (await derive(password, salt)).toString('hex');
}

function account(db: DatabaseSync, row: Record<string, unknown>): Account {
  return {
    ...profile(row, true),
    emailVerified: !!db.prepare('SELECT 1 FROM verified_emails WHERE user_id=?').get(String(row.id))
  };
}

const resetInput = credentials.pick({ password: true }).extend({ token: z.string().regex(/^[a-f0-9]{64}$/) });
const invalidReset = { error: 'This reset link is invalid or expired. Request a new one.' };
const mailDisabled = { error: 'Account email is disabled on this server. Contact the project administrator.' };

export function authentication(db: DatabaseSync, mail?: AccountMail, betaEmails?: ReadonlySet<string>) {
  if (betaEmails && !mail) throw Error('Beta registration requires MAIL_MODE=smtp or a local mail preview.');
  const settings = { mailMode: mail?.mode || 'off', privateBeta: !!betaEmails };
  const router = Router();
  const links = mail && accountLinks(db, mail);
  const preview = mail?.mode === 'preview';
  const cookieName = preview ? 'vectr_preview_session' : 'vectr_session';
  const cookieOptions = {
    httpOnly: true, sameSite: 'strict' as const, path: '/api',
    secure: !preview && process.env.SECURE_COOKIES === 'true'
  };
  function session(req: Request) {
    const key = cookieName + '=';
    const token = req.headers.cookie?.split(/;\s*/).find(item => item.startsWith(key))?.slice(key.length);
    return digest(token && /^[a-f0-9]{64}$/.test(token) ? token : '');
  }
  const attempts = new Map<string, number>();
  let reset = Date.now() + 60000;
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method) && !req.is('application/json')) {
      return res.status(415).json({ error: 'Use application/json.' });
    }
    if (req.get('sec-fetch-site') === 'cross-site') return res.sendStatus(403);
    next();
  });

  router.post('/auth/:action', (req, res, next) => {
    if (req.params.action === 'logout') return next();
    const now = Date.now();
    if (now >= reset) {
      attempts.clear();
      reset = now + 60000;
    }
    const group = ['login', 'register'].includes(req.params.action) ? 'credentials' : 'links';
    const key = group + '/' + (req.ip || 'unknown');
    const count = (attempts.get(key) || 0) + 1;
    attempts.set(key, count);
    if (count > 20) return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
    next();
  });

  router.post(['/auth/register', '/auth/login'], async (req, res, next) => {
    try {
      const register = req.path === '/auth/register';
      const input = (register ? registration : credentials).safeParse(req.body);
      if (!input.success) return res.status(400).json({ error: 'Enter a valid email and a password of 12 to 256 characters.' });
      const { email, password } = input.data;
      // Gate only new signups. Existing accounts keep login, verification and recovery access.
      if (register && betaEmails && !betaEmails.has(email)) {
        return res.status(403).json({
          error: 'Use your approved beta email or ask the Vectr administrator to add your address.'
        });
      }
      let row = db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (register) {
        const hash = await passwordHash(password);
        const id = randomUUID();
        const name = String(input.data['name']);
        const created = db.prepare('INSERT INTO users (id,name,email,password_hash) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING')
          .run(id, name, email, hash);
        if (!created.changes) return res.status(409).json({ error: 'That email is already registered. Sign in instead.' });
        row = { id, name, email };
      } else {
        const [salt, hash] = String(row?.password_hash || secret() + ':').split(':');
        const key = await derive(password, salt);
        // A reset could complete while scrypt is running. Never recreate an invalidated session.
        if (!row || !timingSafeEqual(key, Buffer.from(hash, 'hex')) ||
            !db.prepare('SELECT 1 FROM users WHERE id=? AND password_hash=?').get(row.id, row.password_hash)) {
          return res.status(401).json({ error: 'Incorrect email or password.' });
        }
      }
      const token = secret();
      const now = Date.now();
      db.prepare('DELETE FROM sessions WHERE expires <= ? OR digest = ?').run(now, session(req));
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(token), row.id, now + lifetime);
      res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime });
      const user = account(db, row);
      res.status(register ? 201 : 200).json({ user, ...settings });
      if (links && !user.emailVerified &&
          !db.prepare("SELECT 1 FROM account_tokens WHERE user_id=? AND purpose='verify' AND expires>?").get(row.id, now)) {
        await links.issue(user.id, email, 'verify');
      }
    } catch (error) {
      if (res.headersSent) console.error('Could not prepare a verification email.');
      else next(error);
    }
  });

  router.post('/auth/forgot-password', async (req, res) => {
    if (!links) return res.status(503).json(mailDisabled);
    const parsed = credentials.shape.email.safeParse(req.body?.email);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email address.' });
    // Do not wait for delivery or reveal whether the account exists.
    res.status(202).json({ ok: true });
    try {
      const row = db.prepare('SELECT id FROM users WHERE email=?').get(parsed.data);
      if (row) await links.issue(String(row.id), parsed.data, 'reset');
    } catch { console.error('Could not prepare a password reset email.'); }
  });

  router.post('/auth/reset-password', async (req, res, next) => {
    if (!links) return res.status(503).json(mailDisabled);
    try {
      const input = resetInput.safeParse(req.body);
      if (!input.success) return res.status(400).json(
        credentials.shape.password.safeParse(req.body?.password).success ? invalidReset :
          { error: 'Choose a password of 12 to 256 characters.' });
      const { token, password } = input.data;
      const row = links.lookup('reset', token);
      if (!row) return res.status(400).json(invalidReset);
      const hash = await passwordHash(password);
      const changed = transaction(db, () => {
        if (!links.consume('reset', token, String(row.id))) return false;
        db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hash, row.id);
        db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.id);
        db.prepare('DELETE FROM account_tokens WHERE user_id=?').run(row.id);
        // Setting a password via the email link also proves access to that inbox.
        db.prepare('INSERT OR IGNORE INTO verified_emails VALUES (?,?)').run(row.id, Date.now());
        return true;
      });
      if (!changed) return res.status(400).json(invalidReset);
      if (!current(req)) res.clearCookie(cookieName, cookieOptions);
      res.json({ ok: true });
      await deliver(mail, { to: String(row.email), subject: 'Your Vectr password changed',
        text: 'Your Vectr password was reset and all sessions were signed out. If this was unexpected, contact your administrator immediately.' });
    } catch (error) { next(error); }
  });

  function current(req: Request) {
    const row = db.prepare(`SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.digest=? AND s.expires>?`).get(session(req), Date.now());
    return row ? account(db, row) : null;
  }

  router.get('/auth/session', (req, res) => {
    res.json({ user: current(req), ...settings });
  });
  router.post('/auth/logout', (req, res) => {
    db.prepare('DELETE FROM sessions WHERE digest=?').run(session(req));
    res.clearCookie(cookieName, cookieOptions).json({ ok: true });
  });
  router.use((req, res, next) => {
    const user = current(req);
    if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });
    res.locals.user = user;
    next();
  });
  router.get('/auth/me', (_, res) => res.json({ user: res.locals.user }));

  router.post('/auth/resend-verification', async (_, res, next) => {
    if (!links) return res.status(503).json(mailDisabled);
    const user: Account = res.locals.user;
    if (user.emailVerified) return res.json({ user });
    try {
      const result = await links.issue(user.id, user.email, 'verify');
      if (result === 'throttled') return res.status(429).json({ error: 'Wait one minute between verification emails.' });
      if (result === 'failed') return res.status(503).json({ error: 'Email delivery failed. Try again later.' });
      res.json({ user });
    } catch (error) { next(error); }
  });

  router.post('/auth/verify-email', (req, res) => {
    if (!links) return res.status(503).json(mailDisabled);
    const user: Account = res.locals.user;
    const token = req.body?.token;
    const verified = typeof token === 'string' && transaction(db, () => {
      if (!links.consume('verify', token, user.id)) return false;
      db.prepare('INSERT OR IGNORE INTO verified_emails VALUES (?,?)').run(user.id, Date.now());
      return true;
    });
    if (!verified) return res.status(400).json({ error: 'This link expired, was already used or belongs to another account.' });
    res.json({ user: { ...user, emailVerified: true } });
  });

  router.use((_, res, next) => {
    if (mail && !res.locals.user.emailVerified) {
      return res.status(403).json({ error: 'Verify your email before opening a workspace.' });
    }
    next();
  });
  return router;
}

import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router, type Request } from 'express';
import { z } from 'zod';
import type { User } from '../src/types';

export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const secret = () => randomBytes(32).toString('hex');
const lifetime = 7 * 86400000;
const cookieName = 'vectr_session';
const cookieOptions = {
  httpOnly: true, sameSite: 'strict' as const, path: '/api',
  secure: process.env.SECURE_COOKIES === 'true'
};

function session(req: Request) {
  return digest(req.headers.cookie?.match(/(?:^|;\s*)vectr_session=([a-f0-9]{64})(?:;|$)/)?.[1] || '');
}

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

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).max(256).refine(value => !!value.trim())
});
const registration = credentials.extend({ name: z.string().trim().min(1).max(80) });

export function authentication(db: DatabaseSync) {
  const router = Router();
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

  router.post(['/auth/register', '/auth/login'], async (req, res, next) => {
    try {
      const now = Date.now();
      if (now >= reset) {
        attempts.clear();
        reset = now + 60000;
      }
      const ip = req.ip || 'unknown';
      const count = (attempts.get(ip) || 0) + 1;
      attempts.set(ip, count);
      if (count > 20) return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
      const register = req.path === '/auth/register';
      const input = (register ? registration : credentials).safeParse(req.body);
      if (!input.success) return res.status(400).json({ error: 'Enter a valid email and a password of 12 to 256 characters.' });
      const { email, password } = input.data;
      let row = db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (register) {
        const salt = secret();
        const hash = await derive(password, salt);
        const id = randomUUID();
        const name = String(input.data['name']);
        const created = db.prepare('INSERT INTO users VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING')
          .run(id, name, email, salt + ':' + hash.toString('hex'));
        if (!created.changes) return res.status(409).json({ error: 'That email is already registered. Sign in instead.' });
        row = { id, name, email };
      } else {
        const [salt, hash] = String(row?.password_hash || secret() + ':').split(':');
        const key = await derive(password, salt);
        if (!row || !timingSafeEqual(key, Buffer.from(hash, 'hex'))) {
          return res.status(401).json({ error: 'Incorrect email or password.' });
        }
      }
      const token = secret();
      db.prepare('DELETE FROM sessions WHERE expires <= ? OR digest = ?').run(now, session(req));
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(token), row.id, now + lifetime);
      res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime });
      res.status(register ? 201 : 200).json({ user: profile(row, true) });
    } catch (error) { next(error); }
  });

  router.post('/auth/logout', (req, res) => {
    db.prepare('DELETE FROM sessions WHERE digest=?').run(session(req));
    res.clearCookie(cookieName, cookieOptions).json({ ok: true });
  });
  router.use((req, res, next) => {
    const row = db.prepare(`SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.digest=? AND s.expires>?`).get(session(req), Date.now());
    if (!row) return res.status(401).json({ error: 'Please sign in to continue.' });
    res.locals.user = profile(row, true);
    next();
  });
  router.get('/auth/me', (_, res) => res.json({ user: res.locals.user }));
  return router;
}

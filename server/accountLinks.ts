import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AccountMail, MailMessage } from './mail.js';

export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const secret = () => randomBytes(32).toString('hex');

type Purpose = 'verify' | 'reset';
const minutes = { verify: 24 * 60, reset: 30 };
const cooldown = 60000;

export async function deliver(mail: AccountMail, message: MailMessage) {
  try {
    await mail.send(message);
    return true;
  } catch {
    // SMTP errors may contain addresses, credentials or the entire message.
    console.error('Account email delivery failed. Check mail configuration and provider status.');
    return false;
  }
}

export function accountLinks(db: DatabaseSync, mail: AccountMail) {
  // Local preview links must never work after switching to real email.
  const fingerprint = (purpose: Purpose, token: string) =>
    digest([mail.mode, mail.origin, purpose, token].join('|'));

  async function issue(userId: string, to: string, purpose: Purpose) {
    const now = Date.now();
    const token = secret();
    const hash = fingerprint(purpose, token);
    db.prepare('DELETE FROM account_tokens WHERE expires <= ?').run(now);
    const result = db.prepare(`INSERT INTO account_tokens (user_id, purpose, digest, issued, expires)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, purpose) DO UPDATE SET
      digest=excluded.digest, issued=excluded.issued, expires=excluded.expires
      WHERE account_tokens.issued <= ?`)
      .run(userId, purpose, hash, now, now + minutes[purpose] * 60000, now - cooldown);
    if (!result.changes) return 'throttled';

    const verify = purpose === 'verify';
    const url = mail.origin + '/#' + purpose + '=' + token;
    const sent = await deliver(mail, {
      to, subject: verify ? 'Verify your Vectr email' : 'Reset your Vectr password',
      text: [
        verify ? 'Sign in to Vectr with this email address, then confirm your email.' :
          'Open this link to choose a new password for your Vectr account.',
        url,
        'This link works once and expires in ' + (verify ? '24 hours.' : '30 minutes.'),
        'If you didn’t request this email, ignore it. Never share this link.'
      ].join('\n\n')
    });
    if (!sent) {
      db.prepare('DELETE FROM account_tokens WHERE digest=?').run(hash);
      return 'failed';
    }
    return 'sent';
  }

  function lookup(purpose: Purpose, token: string) {
    if (!/^[a-f0-9]{64}$/.test(token)) return;
    return db.prepare(`SELECT u.id, u.email FROM account_tokens t JOIN users u ON u.id=t.user_id
      WHERE t.purpose=? AND t.digest=? AND t.expires>?`)
      .get(purpose, fingerprint(purpose, token), Date.now());
  }

  // Consume inside the same transaction as the account update, after any asynchronous work.
  function consume(purpose: Purpose, token: string, userId: string) {
    const result = db.prepare(`DELETE FROM account_tokens
      WHERE purpose=? AND digest=? AND user_id=? AND expires>?`)
      .run(purpose, fingerprint(purpose, token), userId, Date.now());
    return result.changes === 1;
  }
  return { issue, lookup, consume };
}

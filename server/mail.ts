import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import nodemailer from 'nodemailer';
import { z } from 'zod';

export type MailMessage = { to: string; subject: string; text: string };
export interface AccountMail {
  mode: 'preview' | 'smtp';
  origin: string;
  send: (message: MailMessage) => Promise<void>;
}

export function configureMail(host: string, port: number, env = process.env): AccountMail | undefined {
  const mode = env.MAIL_MODE || 'off';
  if (mode === 'off') return;
  if (mode === 'preview') {
    if (env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost'].includes(host)) {
      throw Error('Preview mail requires a local development server on 127.0.0.1 or localhost.');
    }
    return {
      mode, origin: 'http://' + host + ':' + port,
      async send({ to, subject, text }) {
        const directory = 'data/mail-preview';
        await mkdir(directory, { recursive: true, mode: 0o700 });
        const path = directory + '/' + Date.now() + '-' + randomUUID() + '.txt';
        await writeFile(path, ['To: ' + to, 'Subject: ' + subject, '', text, ''].join('\n'),
          { flag: 'wx', mode: 0o600 });
      }
    };
  }
  if (mode !== 'smtp') throw Error('MAIL_MODE must be off, preview or smtp.');
  const config = z.object({
    APP_ORIGIN: z.url({ protocol: /^https$/ }),
    SECURE_COOKIES: z.literal('true'),
    SMTP_HOST: z.string().trim().min(1),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_USER: z.string().min(1), SMTP_PASS: z.string().min(1),
    MAIL_FROM: z.email()
  }).safeParse(env);
  if (!config.success) {
    // Validation details could contain credentials. Report field names only.
    throw Error('Check mail settings for ' + config.error.issues.map(issue => issue.path[0]).join(', '));
  }
  const settings = config.data;
  const url = new URL(settings.APP_ORIGIN);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw Error('APP_ORIGIN must contain just the HTTPS site origin.');
  }
  const transport = nodemailer.createTransport({
    host: settings.SMTP_HOST, port: settings.SMTP_PORT,
    secure: settings.SMTP_PORT === 465, requireTLS: true,
    auth: { user: settings.SMTP_USER, pass: settings.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    disableFileAccess: true, disableUrlAccess: true
  });
  return {
    mode, origin: url.origin,
    async send(message) {
      await transport.sendMail({ from: settings.MAIL_FROM, ...message });
    }
  };
}

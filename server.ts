import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createApi } from './server/api.js';
import { configureRegistration } from './server/auth.js';
import { openDatabase } from './server/db.js';
import { configureMail } from './server/mail.js';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const betaEmails = configureRegistration();
  const mail = configureMail(host, port, process.argv.includes('--preview-mail')
    ? { ...process.env, MAIL_MODE: 'preview' } : process.env);
  // Locally accessible preview emails cannot establish ownership of a real inbox.
  const preview = mail?.mode === 'preview' && process.env.VECTR_DB !== ':memory:';
  const db = openDatabase(preview ? 'data/preview.sqlite' : process.env.VECTR_DB);
  if (preview) console.log('Local preview uses data/preview.sqlite and writes account emails to data/mail-preview/.');
  app.disable('x-powered-by');
  app.set('query parser', 'simple');
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' });
    next();
  });
  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', service: 'Vectr', timestamp: new Date().toISOString() });
  });
  app.use('/api/v1', express.json({ limit: '128kb', inflate: false }), createApi(db, mail, betaEmails));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown API route.' }));
  const errors: express.ErrorRequestHandler = (error, _req, res, _next) => {
    const status = [400, 413, 415].includes(error.status) ? error.status : 500;
    if (status === 500) console.error(error);
    res.status(status).json({ error: status === 500 ? 'Server error. Please retry.' : 'Invalid request body.' });
  };
  app.use(errors);

  if (process.argv.includes('--dev') && process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const dist = path.resolve('dist');
    app.use('/assets', express.static(path.join(dist, 'assets')));
    app.get(['/', '/index.html'], (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.listen(port, host, () => console.log(`Vectr listening on http://${host}:${port}`));
}

startServer().catch(error => {
  console.error('Failed to start Vectr', error);
  process.exit(1);
});

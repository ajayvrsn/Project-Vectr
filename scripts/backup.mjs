import 'dotenv/config';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';

const file = process.env.VECTR_DB || 'data/vectr.sqlite';
const directory = resolve(process.argv[2] || 'data/backups');
const snapshot = resolve(directory, 'vectr-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite');
const source = new DatabaseSync(file, { readOnly: true });
try {
  mkdirSync(directory, { recursive: true });
  await backup(source, snapshot);
} finally {
  source.close();
}
const copy = new DatabaseSync(snapshot);
try {
  // Never reactivate a login, invitation or account link when restoring a snapshot.
  copy.exec('DELETE FROM sessions; DELETE FROM invites;');
  if (copy.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='account_tokens'").get()) {
    copy.exec('DELETE FROM account_tokens');
  }
  if (copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw Error('Backup integrity check failed');
  console.log('Verified backup', snapshot);
} finally {
  copy.close();
}

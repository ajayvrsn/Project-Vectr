import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDatabase(file = 'data/vectr.sqlite') {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS verified_emails (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, verified_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS account_tokens (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      purpose TEXT NOT NULL CHECK(purpose IN ('verify', 'reset')),
      digest TEXT UNIQUE NOT NULL, issued INTEGER NOT NULL, expires INTEGER NOT NULL,
      PRIMARY KEY (user_id, purpose)
    );
    CREATE INDEX IF NOT EXISTS account_tokens_expiry ON account_tokens(expires);
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), prefix TEXT NOT NULL, data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS members (
      project_id TEXT REFERENCES projects(id), user_id TEXT REFERENCES users(id),
      PRIMARY KEY(project_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS by_user ON members(user_id);
    CREATE TABLE IF NOT EXISTS invites (
      project_id TEXT PRIMARY KEY REFERENCES projects(id), digest TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS epics (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sprints (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS counters (prefix TEXT PRIMARY KEY, last_number INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), issue_key TEXT UNIQUE NOT NULL,
      data TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS issues_by_project ON issues(project_id);
    CREATE TABLE IF NOT EXISTS issue_trash (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id),
      deleted_at TEXT NOT NULL, issue TEXT NOT NULL, events TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS trash_by_project ON issue_trash(project_id, deleted_at);
    CREATE TABLE IF NOT EXISTS events (
      issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE, kind TEXT NOT NULL, data TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS events_by_issue ON events(issue_id);
  `);
  return db;
}

export function transaction<T>(db: DatabaseSync, operation: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { Issue, Project } from '../src/types';
import { transaction } from './db.js';

// Keep deleted work out of every live query, including search and exports.
// The snapshot and the cascading delete always commit or roll back together.
export function moveToTrash(db: DatabaseSync, issue: Issue) {
  transaction(db, () => {
    const events = db.prepare('SELECT kind, data FROM events WHERE issue_id=? ORDER BY rowid').all(issue.id);
    db.prepare('INSERT INTO issue_trash (id, project_id, deleted_at, issue, events) VALUES (?,?,?,?,?)')
      .run(issue.id, issue.projectId, new Date().toISOString(), JSON.stringify(issue), JSON.stringify(events));
    db.prepare('DELETE FROM issues WHERE id=?').run(issue.id);
  });
}

// Mounted after projectRoutes has resolved projectId against current memberships.
export function trashRoutes(db: DatabaseSync) {
  const router = Router();
  router.use((_, res, next) => {
    if (!res.locals.project) return res.status(404).json({ error: 'Project not found.' });
    next();
  });
  router.get('/', (_, res) => {
    const entries = db.prepare(`SELECT id, deleted_at AS deletedAt, json_extract(issue, '$.key') AS key,
      json_extract(issue, '$.summary') AS summary FROM issue_trash
      WHERE project_id=? ORDER BY deleted_at DESC, rowid DESC`).all(res.locals.project.id);
    res.json({ entries });
  });
  router.post('/:id/restore', (req, res) => {
    const project: Project = res.locals.project;
    const issue = transaction(db, () => {
      const row = db.prepare('SELECT issue, events FROM issue_trash WHERE id=? AND project_id=?')
        .get(req.params.id, project.id);
      if (!row) return;
      const item: Issue = JSON.parse(String(row.issue));
      if (item.assigneeId && !db.prepare('SELECT 1 FROM members WHERE project_id=? AND user_id=?')
        .get(project.id, item.assigneeId)) delete item.assigneeId;
      db.prepare('INSERT INTO issues (id, project_id, issue_key, data) VALUES (?,?,?,?)')
        .run(item.id, project.id, item.key, JSON.stringify(item));
      const insert = db.prepare('INSERT INTO events (issue_id, kind, data) VALUES (?,?,?)');
      for (const event of JSON.parse(String(row.events))) insert.run(item.id, event.kind, event.data);
      db.prepare('DELETE FROM issue_trash WHERE id=? AND project_id=?').run(item.id, project.id);
      return item;
    });
    if (!issue) return res.status(404).json({ error: 'This issue is no longer in Trash.' });
    res.json({ issue });
  });
  router.delete('/:id', (req, res) => {
    const project: Project = res.locals.project;
    if (res.locals.user.id !== project.leadId) {
      return res.status(403).json({ error: 'Only the project owner can permanently delete an issue.' });
    }
    const result = db.prepare('DELETE FROM issue_trash WHERE id=? AND project_id=?').run(req.params.id, project.id);
    if (!result.changes) return res.status(404).json({ error: 'This issue is no longer in Trash.' });
    res.json({ ok: true });
  });
  return router;
}

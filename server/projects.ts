import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';
import { z } from 'zod';
import { transaction } from './db.js';
import { profile } from './auth.js';
import { digest, secret } from './accountLinks.js';
import type { Project, User } from '../src/types';

const projectInput = z.object({
  name: z.string().trim().min(1).max(100),
  key: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,8}$/),
  description: z.string().max(4000).default(''),
  icon: z.string().max(16).default('⚡'),
  category: z.string().max(80).default('Software Engineering')
});

export function members(db: DatabaseSync, projectId: string): User[] {
  return db.prepare(`SELECT u.id,u.name FROM users u JOIN members m ON u.id=m.user_id
    WHERE m.project_id=? ORDER BY u.name`).all(projectId).map(row => profile(row));
}

export function projectRoutes(db: DatabaseSync) {
  const router = Router();
  router.use((req, res, next) => {
    const rows = db.prepare(`SELECT p.data FROM projects p JOIN members m ON m.project_id=p.id
      WHERE m.user_id=? ORDER BY p.rowid`).all(res.locals.user.id);
    const projects: Project[] = rows.map(row => JSON.parse(String(row.data)));
    res.locals.projects = projects;
    const projectId = req.query.projectId ?? req.body?.projectId;
    res.locals.project = projects.find(p => p.id === projectId);
    if (projectId != null && !res.locals.project) return res.status(404).json({ error: 'Project not found.' });
    next();
  });

  router.get('/projects', (_, res) => res.json({ projects: res.locals.projects }));
  router.get('/users', (_, res) => {
    const { user, project } = res.locals;
    res.json({ users: project ? members(db, project.id) : [user] });
  });
  router.post('/projects', (req, res) => {
    const parsed = projectInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a project name and a key of 1–8 letters or numbers.' });
    const project: Project = { ...parsed.data, id: randomUUID(), leadId: res.locals.user.id };
    transaction(db, () => {
      db.prepare('INSERT INTO projects VALUES (?,?,?,?)').run(project.id, project.leadId, project.key, JSON.stringify(project));
      db.prepare('INSERT INTO members VALUES (?,?)').run(project.id, project.leadId);
    });
    res.status(201).json({ project });
  });

  router.use('/projects/:id', (req, res, next) => {
    const project = res.locals.projects.find((p: Project) => p.id === req.params.id);
    if (!project || project.leadId !== res.locals.user.id) {
      return res.status(403).json({ error: 'Only the project owner can manage access.' });
    }
    next();
  });
  router.post('/projects/:id/invite', (req, res) => {
    const token = secret();
    const expires = Date.now() + 86400000;
    db.prepare('INSERT OR REPLACE INTO invites VALUES (?,?,?)').run(req.params.id, digest(token), expires);
    res.status(201).json({ token, expires });
  });
  router.delete('/projects/:id/invite', (req, res) => {
    db.prepare('DELETE FROM invites WHERE project_id=?').run(req.params.id);
    res.json({ ok: true });
  });
  router.post('/join', (req, res) => {
    const hash = digest(String(req.body?.token || ''));
    const row = db.prepare(`SELECT p.data FROM projects p JOIN invites i ON i.project_id=p.id
      WHERE i.digest=? AND i.expires>?`).get(hash, Date.now());
    if (!row) return res.status(404).json({ error: 'This invitation is invalid or expired. Ask for a new link.' });
    const project: Project = JSON.parse(String(row.data));
    if (!res.locals.projects.some((p: Project) => p.id === project.id)) {
      transaction(db, () => {
        db.prepare('DELETE FROM invites WHERE digest=?').run(hash);
        db.prepare('INSERT INTO members VALUES (?,?)').run(project.id, res.locals.user.id);
      });
    }
    res.json({ project });
  });
  router.delete('/projects/:id/members/:userId', (req, res) => {
    const { id, userId } = req.params;
    if (userId === res.locals.user.id) return res.status(400).json({ error: 'The owner must remain a member.' });
    transaction(db, () => {
      db.prepare('DELETE FROM members WHERE project_id=? AND user_id=?').run(id, userId);
      db.prepare("UPDATE issues SET data=json_remove(data, '$.assigneeId') WHERE project_id=? AND json_extract(data,'$.assigneeId')=?")
        .run(id, userId);
      db.prepare('DELETE FROM invites WHERE project_id=?').run(id);
    });
    res.json({ ok: true });
  });
  return router;
}

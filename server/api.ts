import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authentication } from './auth.js';
import type { AccountMail } from './mail.js';
import { transaction } from './db.js';
import { members, projectRoutes } from './projects.js';
import { moveToTrash, trashRoutes } from './trash.js';
import type { Issue, Sprint, Epic, Project } from '../src/types';
import { projectStats } from '../src/stats.js';

const title = z.string().trim().min(1).max(240);
const status = z.enum(['BACKLOG', 'SELECTED', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']);
const tags = z.array(z.string().trim().min(1).max(50)).max(20);
const issueInput = z.object({
  summary: title,
  description: z.string().max(20000),
  type: z.enum(['STORY', 'BUG', 'TASK', 'EPIC', 'SUBTASK']),
  priority: z.enum(['HIGHEST', 'HIGH', 'MEDIUM', 'LOW', 'LOWEST']),
  status,
  storyPoints: z.number().int().min(0).max(40),
  assigneeId: z.string().nullish(),
  epicId: z.string().nullish(),
  sprintId: z.string().nullish(),
  labels: tags,
  components: tags
}).partial();

type RecordTypes = { issues: Issue; sprints: Sprint; epics: Epic };

export function createApi(db: DatabaseSync, mail?: AccountMail, betaEmails?: ReadonlySet<string>) {
  const router = Router();
  router.use(authentication(db, mail, betaEmails));
  router.use(projectRoutes(db));
  router.use('/trash', trashRoutes(db));

  // All listing queries intersect the requested project with the caller's memberships.
  function list<K extends keyof RecordTypes>(table: K, userId: string, project?: Project): RecordTypes[K][] {
    const id = project?.id || null;
    return db.prepare(`SELECT r.data FROM ${table} r JOIN members m ON r.project_id=m.project_id
      WHERE m.user_id=? AND (? IS NULL OR r.project_id=?) ORDER BY r.rowid`)
      .all(userId, id, id).map(row => JSON.parse(String(row.data)));
  }

  router.get('/workspace', (_, res) => {
    const { project, user } = res.locals;
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    res.json({
      users: members(db, project.id), issues: list('issues', user.id, project),
      epics: list('epics', user.id, project), sprints: list('sprints', user.id, project)
    });
  });
  router.get('/analytics/stats', (_, res) => {
    const { project, user } = res.locals;
    res.json({ stats: projectStats(list('issues', user.id, project), list('sprints', user.id, project)) });
  });

  for (const table of ['epics', 'sprints'] as const) {
    router.get('/' + table, (_, res) => res.json({ [table]: list(table, res.locals.user.id, res.locals.project) }));
  }

  router.post('/epics', (req, res) => {
    const { project } = res.locals;
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const parsed = z.object({ summary: title, description: z.string().max(4000).default(''),
      color: z.string().regex(/^#[a-f0-9]{6}$/i).default('#047857') }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid epic details.' });
    const number = list('epics', res.locals.user.id, project).length + 1;
    const epic: Epic = { ...parsed.data, id: randomUUID(), projectId: project.id,
      key: `${project.key}-EPIC-${number}`, status: 'IN_PROGRESS' };
    db.prepare('INSERT INTO epics VALUES (?,?,?)').run(epic.id, project.id, JSON.stringify(epic));
    res.status(201).json({ epic });
  });

  const sprintInput = z.object({
    name: title, goal: z.string().max(4000).optional(), startDate: z.iso.datetime().optional(),
    endDate: z.iso.datetime().optional(), status: z.enum(['FUTURE', 'ACTIVE', 'CLOSED']).optional()
  });
  router.post('/sprints', (req, res) => {
    const { project } = res.locals;
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const parsed = sprintInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid sprint details.' });
    const startDate = parsed.data.startDate || new Date().toISOString();
    const endDate = parsed.data.endDate || new Date(Date.parse(startDate) + 14 * 86400000).toISOString();
    if (Date.parse(endDate) <= Date.parse(startDate)) return res.status(400).json({ error: 'Check the sprint dates.' });
    const sprint: Sprint = { id: randomUUID(), projectId: project.id, name: parsed.data.name,
      goal: parsed.data.goal || '', startDate, endDate, status: 'FUTURE' };
    db.prepare('INSERT INTO sprints VALUES (?,?,?)').run(sprint.id, project.id, JSON.stringify(sprint));
    res.status(201).json({ sprint });
  });
  router.patch('/sprints/:id', (req, res) => {
    const sprints = list('sprints', res.locals.user.id);
    const current = sprints.find(s => s.id === req.params.id);
    if (!current) return res.status(404).json({ error: 'Sprint not found.' });
    const parsed = sprintInput.pick({ name: true, goal: true, status: true }).partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid sprint details.' });
    const sprint = { ...current, ...parsed.data };
    if (sprint.status === 'ACTIVE' && sprints.some(s =>
      s.projectId === sprint.projectId && s.id !== sprint.id && s.status === 'ACTIVE')) {
      return res.status(409).json({ error: 'Finish the active sprint before starting a new one.' });
    }
    db.prepare('UPDATE sprints SET data=? WHERE id=?').run(JSON.stringify(sprint), sprint.id);
    res.json({ sprint });
  });

  router.get('/issues', (req, res) => {
    const q = req.query;
    const search = String(q.search || '').toLowerCase();
    const issues = list('issues', res.locals.user.id, res.locals.project).filter(i =>
      (!q.status || i.status === q.status) && (!q.priority || i.priority === q.priority) &&
      (!q.type || i.type === q.type) && (!q.epicId || i.epicId === q.epicId) &&
      (!q.assigneeId || (i.assigneeId || 'unassigned') === q.assigneeId) &&
      (!q.sprintId || (i.sprintId || 'backlog') === q.sprintId) &&
      [i.key, i.summary, i.description].some(text => text.toLowerCase().includes(search)));
    res.json({ issues, total: issues.length });
  });

  function validLinks(projectId: string, issue: Partial<Issue>) {
    return (!issue.assigneeId || db.prepare('SELECT 1 FROM members WHERE project_id=? AND user_id=?').get(projectId, issue.assigneeId))
      && (!issue.sprintId || db.prepare('SELECT 1 FROM sprints WHERE project_id=? AND id=?').get(projectId, issue.sprintId))
      && (!issue.epicId || db.prepare('SELECT 1 FROM epics WHERE project_id=? AND id=?').get(projectId, issue.epicId));
  }
  function addEvent(issueId: string, kind: string, data: object) {
    const event = { id: randomUUID(), issueId, ...data };
    db.prepare('INSERT INTO events VALUES (?,?,?)').run(issueId, kind, JSON.stringify(event));
    return event;
  }

  router.post('/issues', (req, res) => {
    const { project, user } = res.locals;
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const parsed = issueInput.required({ summary: true }).safeParse(req.body);
    if (!parsed.success || !validLinks(project.id, parsed.data)) {
      return res.status(400).json({ error: 'Check issue fields, assignee and project links.' });
    }
    const data = parsed.data;
    const issue = transaction(db, () => {
      const row = db.prepare(`INSERT INTO counters VALUES (?,101)
        ON CONFLICT(prefix) DO UPDATE SET last_number=last_number+1 RETURNING last_number`).get(project.key);
      const now = new Date().toISOString();
      const item: Issue = {
        description: '', priority: 'MEDIUM', type: 'STORY', storyPoints: 0, labels: [], components: [],
        ...data, summary: data.summary, id: randomUUID(), key: `${project.key}-${row.last_number}`,
        status: data.sprintId ? 'SELECTED' : data.status || 'BACKLOG',
        projectId: project.id, order: Number(row.last_number), reporterId: user.id, createdAt: now, updatedAt: now
      };
      db.prepare('INSERT INTO issues VALUES (?,?,?,?)').run(item.id, project.id, item.key, JSON.stringify(item));
      addEvent(item.id, 'activity', { userId: user.id, field: 'issue', oldValue: 'New', newValue: item.key, timestamp: now });
      return item;
    });
    res.status(201).json({ issue });
  });

  // Apply the membership check to every detail, edit and child-resource route.
  router.use('/issues/:id', (req, res, next) => {
    const row = db.prepare(`SELECT i.data FROM issues i JOIN members m ON m.project_id=i.project_id
      WHERE m.user_id=? AND (i.id=? OR i.issue_key=?)`).get(res.locals.user.id, req.params.id, req.params.id.toUpperCase());
    if (!row) return res.status(404).json({ error: 'Issue not found.' });
    res.locals.issue = JSON.parse(String(row.data));
    next();
  });
  router.get('/issues/:id', (_, res) => {
    const issue: Issue = res.locals.issue;
    const events = (kind: string) => db.prepare('SELECT data FROM events WHERE issue_id=? AND kind=? ORDER BY rowid')
      .all(issue.id, kind).map(row => JSON.parse(String(row.data)));
    res.json({ issue, activity: events('activity').reverse(), attachments: events('attachment'), comments: events('comment') });
  });
  const update: RequestHandler = (req, res) => {
    const issue: Issue = res.locals.issue;
    const parsed = req.path.endsWith('/status') ? z.object({ status }).safeParse(req.body) : issueInput.safeParse(req.body);
    if (!parsed.success || !validLinks(issue.projectId, parsed.data)) {
      return res.status(400).json({ error: 'Check issue fields, assignee and project links.' });
    }
    const changes: Partial<Issue> = parsed.data;
    if (changes.status === 'BACKLOG') changes.sprintId = null;
    else if (changes.sprintId && !changes.status && issue.status === 'BACKLOG') changes.status = 'SELECTED';
    else if (changes.sprintId === null && !changes.status) changes.status = 'BACKLOG';
    const next = { ...issue, ...changes, updatedAt: new Date().toISOString() };
    transaction(db, () => {
      for (const field of Object.keys(changes) as (keyof Issue)[]) {
        if (issue[field] === next[field] || field === 'description') continue;
        addEvent(issue.id, 'activity', { userId: res.locals.user.id, field,
          oldValue: String(issue[field] ?? 'None'), newValue: String(next[field] ?? 'None'), timestamp: next.updatedAt });
      }
      db.prepare('UPDATE issues SET data=? WHERE id=?').run(JSON.stringify(next), issue.id);
    });
    res.json({ issue: next });
  };
  router.patch(['/issues/:id', '/issues/:id/status'], update);
  router.delete('/issues/:id', (_, res) => {
    moveToTrash(db, res.locals.issue);
    res.json({ issue: res.locals.issue });
  });
  router.post('/issues/:id/comments', (req, res) => {
    const input = z.string().trim().min(1).max(8000).safeParse(req.body?.content);
    if (!input.success) return res.status(400).json({ error: 'Enter a comment of up to 8,000 characters.' });
    const comment = addEvent(res.locals.issue.id, 'comment', {
      userId: res.locals.user.id, content: input.data, createdAt: new Date().toISOString()
    });
    res.status(201).json({ comment });
  });
  router.post('/issues/:id/attachments', (req, res) => {
    const parsed = z.url({ protocol: /^https$/ }).max(2048).safeParse(req.body?.url);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid HTTPS link.' });
    const attachment = addEvent(res.locals.issue.id, 'attachment', {
      uploaderId: res.locals.user.id, fileName: new URL(parsed.data).hostname, url: parsed.data,
      fileType: 'text/uri-list', fileSize: 0, uploadedAt: new Date().toISOString()
    });
    res.status(201).json({ attachment });
  });
  router.get('/openapi.json', (_, res) => {
    res.json({
      openapi: '3.0.3', info: { title: 'Vectr workspace API', version: '1.0.0' },
      components: { securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'vectr_session' } } },
      security: [{ session: [] }],
      paths: Object.fromEntries(['issues', 'projects', 'epics', 'sprints', 'users', 'analytics/stats'].map(route =>
        ['/api/v1/' + route, { get: { summary: 'Read ' + route, responses: { '200': { description: 'Workspace data' } } } }]))
    });
  });
  return router;
}

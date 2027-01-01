import { demoStorage, demoStorageKey } from '../environment';
import type { ActivityLog, Attachment, Comment, Epic, Issue, Project, Sprint } from '../types';
import { demoUser } from './identity';
import { members, sampleWorkspace } from './seed';

type Workspace = ReturnType<typeof sampleWorkspace>;

// Each request works on its own snapshot so a failed save cannot change the UI.
function snapshot(): Workspace {
  const saved = demoStorage.getItem(demoStorageKey);
  if (saved) {
    try { return JSON.parse(saved); }
    catch { demoStorage.removeItem(demoStorageKey); }
  }
  const initial = sampleWorkspace();
  demoStorage.setItem(demoStorageKey, JSON.stringify(initial));
  return initial;
}

function detail(db: Workspace, issue: Issue) {
  const related = (item: { issueId: string }) => item.issueId === issue.id;
  return { issue, activity: db.activity.filter(related), comments: db.comments.filter(related),
    attachments: db.attachments.filter(related) };
}

function changeIssue(db: Workspace, issue: Issue, patch: Partial<Issue>) {
  if (patch.status === 'BACKLOG') patch.sprintId = null;
  else if (patch.sprintId && issue.status === 'BACKLOG' && !patch.status) patch.status = 'SELECTED';
  else if (patch.sprintId === null && !patch.status) patch.status = 'BACKLOG';
  const timestamp = new Date().toISOString();
  for (const field of Object.keys(patch) as (keyof Issue)[]) {
    if (patch[field] === issue[field] || field === 'description') continue;
    const event: ActivityLog = {
      id: crypto.randomUUID(), issueId: issue.id, userId: demoUser.id, field, timestamp,
      oldValue: String(issue[field] ?? 'None'), newValue: String(patch[field] ?? 'None')
    };
    db.activity.unshift(event);
  }
  Object.assign(issue, patch, { updatedAt: timestamp });
}

function createIssue(db: Workspace, project: Project, input: Partial<Issue>) {
  const number = (db.counters[project.key] ?? 100) + 1;
  db.counters[project.key] = number;
  const now = new Date().toISOString();
  const issue: Issue = {
    summary: '', description: '', storyPoints: 0, type: 'STORY', priority: 'MEDIUM',
    ...input, id: crypto.randomUUID(), key: project.key + '-' + number, projectId: project.id,
    labels: input.labels ?? [], components: input.components ?? [],
    status: input.sprintId ? 'SELECTED' : input.status ?? 'BACKLOG',
    reporterId: demoUser.id, order: number, createdAt: now, updatedAt: now
  };
  db.issues.push(issue);
  db.activity.unshift({ id: crypto.randomUUID(), issueId: issue.id, userId: demoUser.id, field: 'issue',
    oldValue: 'New', newValue: issue.key, timestamp: now });
  return { issue };
}

function route(db: Workspace, path: string, body: object, method: string) {
  const [resource, query] = path.split('?');
  const params = new URLSearchParams(query);
  const [, collection, id, child] = resource.split('/');
  if (resource === '/projects') {
    if (method === 'GET') return { projects: db.projects };
    if (method === 'POST') {
      const project = { ...body as Project, id: crypto.randomUUID(), leadId: demoUser.id };
      db.projects.push(project);
      return { project };
    }
  }
  if (resource === '/issues' && method === 'GET') {
    const term = params.get('search')?.toLowerCase() ?? '';
    return { issues: db.issues.filter(i => (!params.has('assigneeId') || i.assigneeId === params.get('assigneeId')) &&
      [i.key, i.summary, i.description].some(text => text.toLowerCase().includes(term))) };
  }
  if (collection === 'issues' && id) {
    const issue = db.issues.find(i => i.id === id);
    if (!issue) throw Error('Issue no longer exists.');
    if (method === 'GET') return detail(db, issue);
    if (method === 'PATCH') {
      changeIssue(db, issue, { ...body });
      return { issue };
    }
    if (method === 'DELETE') {
      (db.trash ??= []).unshift({ issue, deletedAt: new Date().toISOString() });
      db.issues = db.issues.filter(i => i.id !== id);
      return { ok: true };
    }
    if (method === 'POST' && child === 'comments') {
      const comment: Comment = { id: crypto.randomUUID(), content: (body as Comment).content,
        issueId: id, userId: demoUser.id, createdAt: new Date().toISOString() };
      db.comments.push(comment);
      return { comment };
    }
    if (method === 'POST' && child === 'attachments') {
      const url = (body as Attachment).url;
      if (!URL.canParse(url) || new URL(url).protocol !== 'https:') throw Error('Use an HTTPS link.');
      const attachment: Attachment = { id: crypto.randomUUID(), issueId: id, url, fileName: new URL(url).hostname,
        fileSize: 0, fileType: 'text/uri-list', uploadedAt: new Date().toISOString(), uploaderId: demoUser.id };
      db.attachments.push(attachment);
      return { attachment };
    }
  }
  if (collection === 'sprints' && id && method === 'PATCH') {
    const sprint = db.sprints.find(s => s.id === id);
    if (!sprint) throw Error('Sprint no longer exists.');
    const { status } = body as Sprint;
    if (status === 'ACTIVE' && db.sprints.some(s => s.projectId === sprint.projectId && s.status === 'ACTIVE')) {
      throw Error('Finish the active sprint before starting a new one.');
    }
    sprint.status = status;
    return { sprint };
  }
  const projectId = params.get('projectId') ?? (body as { projectId?: string }).projectId;
  const project = db.projects.find(p => p.id === projectId);
  if (!project) throw Error('This action is unavailable in the demo.');
  const belongs = (record: { projectId: string }) => record.projectId === project.id;
  if (collection === 'trash') {
    const trash = db.trash ?? [];
    if (method === 'GET') return { entries: trash.filter(t => belongs(t.issue))
      .map(({ issue: { id, key, summary }, deletedAt }) => ({ id, key, summary, deletedAt })) };
    const entry = trash.find(t => belongs(t.issue) && t.issue.id === id);
    if (!entry) throw Error('This issue is no longer in Trash.');
    if (method === 'POST' && child === 'restore') db.issues.push(entry.issue);
    else if (method === 'DELETE' && project.leadId === demoUser.id) {
      db.comments = db.comments.filter(c => c.issueId !== id);
      db.activity = db.activity.filter(a => a.issueId !== id);
      db.attachments = db.attachments.filter(a => a.issueId !== id);
    } else throw Error('This action is unavailable.');
    db.trash = trash.filter(t => t !== entry);
    return { issue: entry.issue };
  }
  if (resource === '/workspace' && method === 'GET') {
    return { users: members(project.id), issues: db.issues.filter(belongs),
      sprints: db.sprints.filter(belongs), epics: db.epics.filter(belongs) };
  }
  if (method === 'POST') {
    if (resource === '/issues') return createIssue(db, project, body);
    if (resource === '/sprints') {
      const sprint: Sprint = { ...body as Sprint, id: crypto.randomUUID(), status: 'FUTURE',
        startDate: new Date().toISOString(), endDate: new Date(Date.now() + 14 * 86400000).toISOString() };
      db.sprints.push(sprint);
      return { sprint };
    }
    if (resource === '/epics') {
      const epic: Epic = { ...body as Epic, id: crypto.randomUUID(), status: 'PLANNED', color: '#047857',
        key: project.key + '-EPIC-' + (db.epics.filter(belongs).length + 1) };
      db.epics.push(epic);
      return { epic };
    }
  }
  throw Error('This action is unavailable in the demo.');
}

export function demoRequest(path: string, data: object = {}, method: string) {
  const db = snapshot();
  const result = route(db, path, data, method);
  if (method !== 'GET') {
    try { demoStorage.setItem(demoStorageKey, JSON.stringify(db)); }
    catch { throw Error('Demo storage is full. Reset the demo to start again.'); }
  }
  return result;
}

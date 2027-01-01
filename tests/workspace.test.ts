import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import express from 'express';
import { createApi } from '../server/api';
import { openDatabase } from '../server/db';

async function serve(file: string) {
  const db = openDatabase(file);
  const server = express().use(express.json()).use(createApi(db)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return {
    db,
    close() { server.close(); db.close(); },
    async request(path: string, cookie = '', data?: object, status = 200, method = data ? 'POST' : 'GET') {
      const response = await fetch(`http://127.0.0.1:${address.port}` + path, {
        method, headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(data)
      });
      const body = await response.json();
      assert.equal(response.status, status, method + ' ' + path + ' ' + JSON.stringify(body));
      return { ...body, cookie: response.headers.get('set-cookie')?.split(';')[0] };
    }
  };
}

const account = (name: string) => ({ name, email: name + '@example.org', password: 'a long test password' });

test('private projects, single-use invites, scoped access, assignments and revocation', async t => {
  const { request, close } = await serve(':memory:');
  t.after(close);
  await request('/issues', '', undefined, 401);
  await request('/auth/login', '', account('ghost'), 401);
  const owner = await request('/auth/register', '', account('owner'), 201);
  await request('/auth/login', '', { ...account('owner'), password: 'wrong password' }, 401);
  const guest = await request('/auth/register', '', account('guest'), 201);
  const stranger = await request('/auth/register', '', account('other'), 201);
  const { project } = await request('/projects', owner.cookie, { name: 'Private', key: 'PRV' }, 201);
  const projectId = project.id;
  const path = '/projects/' + projectId;
  const { issue } = await request('/issues', owner.cookie, { projectId, summary: 'Review' }, 201);
  const detail = '/issues/' + issue.id;
  await request(detail, guest.cookie, undefined, 404);
  await request('/issues/' + issue.key, guest.cookie, undefined, 404);
  await request('/issues/' + issue.key, guest.cookie, { status: 'DONE' }, 404, 'PATCH');
  await request(detail + '/comments', guest.cookie, { content: 'hello' }, 404);
  await request('/issues', guest.cookie, { projectId, summary: 'Comment' }, 404);
  assert.equal((await request('/analytics/stats', guest.cookie)).stats.totalIssues, 0);
  const { token } = await request(path + '/invite', owner.cookie, {}, 201);
  await request('/join', guest.cookie, { token });
  assert.equal((await request('/issues/' + issue.key, guest.cookie)).issue.id, issue.id);
  await request('/join', stranger.cookie, { token }, 404);
  await request(path + '/invite', guest.cookie, {}, 403);
  assert.equal((await request('/users?projectId=' + projectId, guest.cookie)).users.length, 2);
  await request(detail, guest.cookie, { assigneeId: stranger.user.id }, 400, 'PATCH');
  await request(detail, owner.cookie, { assigneeId: guest.user.id }, 200, 'PATCH');
  const personal = await request('/projects', guest.cookie, { name: 'Personal', key: 'ME' }, 201);
  const own = await request('/issues', guest.cookie, {
    projectId: personal.project.id, summary: 'Plan next week', assigneeId: guest.user.id
  }, 201);
  await request('/issues', guest.cookie, { projectId: personal.project.id, summary: 'Unassigned' }, 201);
  const assignments = '/issues?assigneeId=' + guest.user.id;
  assert.deepEqual((await request(assignments, guest.cookie)).issues, [(await request(detail, guest.cookie)).issue, own.issue]);
  assert.equal((await request(assignments, owner.cookie)).total, 1);
  assert.equal((await request(assignments, stranger.cookie)).total, 0);
  await request(detail + '/comments', guest.cookie, { content: 'Ready' }, 201);
  assert.equal((await request(detail, owner.cookie)).comments[0].userId, guest.user.id);
  await request(path + '/members/' + guest.user.id, owner.cookie, {}, 200, 'DELETE');
  await request('/issues/' + issue.key, guest.cookie, undefined, 404);
  assert.equal((await request(detail, owner.cookie)).issue.assigneeId, undefined);
  await request(detail, guest.cookie, {}, 404, 'DELETE');
  assert.deepEqual((await request(assignments, guest.cookie)).issues, [own.issue]);
  assert.equal((await request('/issues', guest.cookie)).total, 2);
  await request('/issues?projectId=' + projectId, guest.cookie, undefined, 404);
  await request('/auth/logout', owner.cookie, {});
  await request('/auth/me', owner.cookie, undefined, 401);
});

test('Trash isolates removed work, preserves details and restricts permanent deletion', async t => {
  const { request, close } = await serve(':memory:');
  t.after(close);
  const owner = await request('/auth/register', '', account('lead'), 201);
  const member = await request('/auth/register', '', account('member'), 201);
  const { project } = await request('/projects', owner.cookie, { name: 'Work', key: 'WK' }, 201);
  const other = await request('/projects', owner.cookie, { name: 'Other', key: 'OT' }, 201);
  const scope = '?projectId=' + project.id;
  const path = '/projects/' + project.id;
  const { token } = await request(path + '/invite', owner.cookie, {}, 201);
  await request('/join', member.cookie, { token });
  const { issue } = await request('/issues', owner.cookie, {
    projectId: project.id, summary: 'Restore me', status: 'IN_PROGRESS', assigneeId: member.user.id
  }, 201);
  const detail = '/issues/' + issue.key;
  const entry = '/trash/' + issue.id;
  await request(detail + '/comments', member.cookie, { content: 'Keep this comment' }, 201);
  await request(detail + '/attachments', owner.cookie, { url: 'https://example.org/report' }, 201);
  const before = await request(detail, owner.cookie);
  await request(detail, member.cookie, {}, 200, 'DELETE');
  await request(detail, owner.cookie, undefined, 404);
  await request(detail + '/comments', member.cookie, { content: 'Late' }, 404);
  assert.equal((await request('/issues?search=restore', member.cookie)).total, 0);
  assert.equal((await request('/analytics/stats' + scope, owner.cookie)).stats.totalIssues, 0);
  assert.equal((await request('/workspace' + scope, owner.cookie)).issues.length, 0);
  assert.equal((await request('/trash' + scope, member.cookie)).entries[0].key, issue.key);
  await request(entry + '/restore?projectId=' + other.project.id, owner.cookie, {}, 404);
  await request(entry + scope, member.cookie, {}, 403, 'DELETE');
  await request(entry + '/restore' + scope, member.cookie, {});
  assert.deepEqual(await request(detail, owner.cookie), before);
  await request(entry + '/restore' + scope, owner.cookie, {}, 404);
  await request(detail, owner.cookie, {}, 200, 'DELETE');
  await request(path + '/members/' + member.user.id, owner.cookie, {}, 200, 'DELETE');
  await request('/trash' + scope, member.cookie, undefined, 404);
  await request(entry + '/restore' + scope, member.cookie, {}, 404);
  await request(entry + '/restore' + scope, owner.cookie, {});
  assert.equal((await request(detail, owner.cookie)).issue.assigneeId, undefined);
  await request(detail, owner.cookie, {}, 200, 'DELETE');
  await request(entry + scope, owner.cookie, {}, 200, 'DELETE');
  await request(entry + '/restore' + scope, owner.cookie, {}, 404);
  assert.deepEqual((await request('/trash' + scope, owner.cookie)).entries, []);
});

test('restart preserves login, issues, history, counters and real project metrics', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'vectr-test-'));
  const file = join(dir, 'test.sqlite');
  let app = await serve(file);
  t.after(() => { app.close(); rmSync(dir, { recursive: true, force: true }); });
  const { cookie, user } = await app.request('/auth/register', '', account('tester'), 201);
  app.db.prepare('INSERT INTO verified_emails VALUES (?,?)').run(user.id, Date.now());
  app.db.prepare('INSERT INTO account_tokens VALUES (?,?,?,?,?)')
    .run(user.id, 'reset', 'example token digest', Date.now(), Date.now() + 60000);
  const { project } = await app.request('/projects', cookie, { key: 'A', name: 'One' }, 201);
  const projectId = project.id;
  const other = (await app.request('/projects', cookie, { key: 'B', name: 'Two' }, 201)).project;
  const { sprint } = await app.request('/sprints', cookie, { name: 'Sprint', projectId }, 201);
  await app.request('/issues', cookie, { summary: 'Invalid', sprintId: sprint.id, projectId: other.id }, 400);
  const { issue } = await app.request('/issues', cookie, { summary: 'Finish', storyPoints: 5, projectId }, 201);
  const detail = '/issues/' + issue.id;
  const moved = await app.request(detail, cookie, { sprintId: sprint.id }, 200, 'PATCH');
  assert.equal(moved.issue.status, 'SELECTED');
  await app.request(detail + '/status', cookie, { status: 'DONE' }, 200, 'PATCH');
  await app.request(detail + '/attachments', cookie, { url: 'javascript:void(0)' }, 400);
  const snapshots = join(dir, 'backups');
  execFileSync(process.execPath, ['scripts/backup.mjs', snapshots], {
    env: { ...process.env, VECTR_DB: file }
  });
  const restored = await serve(join(snapshots, readdirSync(snapshots).find(name => name.endsWith('.sqlite'))));
  try {
    await restored.request('/auth/me', cookie, undefined, 401);
    const recovered = await restored.request('/auth/login', '', account('tester'));
    assert.equal(recovered.user.emailVerified, true);
    assert.equal(restored.db.prepare('SELECT 1 FROM account_tokens').get(), undefined);
    assert.equal((await restored.request(detail, recovered.cookie)).issue.status, 'DONE');
  } finally {
    restored.close();
  }
  app.close();
  app = await serve(file);
  const login = await app.request('/auth/login', '', account('tester'));
  assert.equal((await app.request(detail, login.cookie)).activity.length, 4);
  const report = await app.request('/analytics/stats?projectId=' + projectId, cookie);
  assert.equal(report.stats.velocityPerSprint[0].completed, 5);
  assert.equal((await app.request('/analytics/stats?projectId=' + other.id, cookie)).stats.totalIssues, 0);
  assert.equal((await app.request('/issues', cookie, { summary: 'Next', projectId }, 201)).issue.key, 'A-102');
  await app.request(detail, cookie, { sprintId: null }, 200, 'PATCH');
  assert.equal((await app.request(detail, cookie)).issue.status, 'BACKLOG');
});

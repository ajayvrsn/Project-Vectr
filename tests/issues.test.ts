import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { createApi } from '../server/api';
import { openDatabase } from '../server/db';

test('issue identity survives deletion, shared prefixes and edits', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const app = express().use(express.json()).use(createApi(db));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const origin = `http://127.0.0.1:${address.port}`;
  const auth = await fetch(origin + '/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'owner@example.com', password: 'test-password', name: 'Owner' })
  });
  assert.equal(auth.status, 201);
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  async function request(path: string, data: object, method = 'POST', expected = 201) {
    const response = await fetch(origin + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(data)
    });
    assert.equal(response.status, expected);
    return response.json();
  }
  const project = async (key: string) => (await request('/projects', { key, name: key })).project.id;
  const create = async (projectId: string) => (await request('/issues', { projectId, summary: 'Sample' })).issue;
  await request('/issues', { summary: 'No project' }, 'POST', 404);
  const id = await project('VEC');
  const first = await create(id);
  const middle = await create(id);
  const last = await create(id);
  assert.deepEqual([first.key, middle.key, last.key], ['VEC-101', 'VEC-102', 'VEC-103']);
  await request('/issues/' + middle.id, {}, 'DELETE', 200);
  const next = await create(id);
  assert.equal(next.key, 'VEC-104');
  await request('/issues/' + next.id, {}, 'DELETE', 200);
  assert.equal((await create(await project('vec'))).key, 'VEC-105');
  assert.equal((await create(await project('APP'))).key, 'APP-101');
  const { issue } = await request('/issues/' + last.id, { key: first.key, id: first.id, summary: 'Edited' }, 'PATCH', 200);
  assert.equal(issue.id, last.id);
  assert.equal(issue.key, last.key);
  assert.equal(issue.summary, 'Edited');
});

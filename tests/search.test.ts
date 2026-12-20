import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchIssues } from '../src/issueSearch';

const bug = {
  key: 'APP-101', summary: 'Fix login', description: 'OAuth example:one', status: 'IN_PROGRESS',
  priority: 'HIGH', type: 'BUG', labels: ['API'], assigneeId: 'u'
} as const;
const assigned = { ...bug, labels: [...bug.labels] };
const other = { ...assigned, key: 'APP-102', priority: 'HIGHEST', assigneeId: undefined } as const;
const rows = [assigned, other];
const search = (query: string) => searchIssues(rows, query, [{ id: 'u', name: 'Sam Lee' }], 'u');

test('combines text, exact fields and normalized status', () => {
  assert.deepEqual(search('  login   TYPE:bug priority:high status:in-progress label:api '), [assigned]);
  assert.deepEqual(search('API OAuth Sam'), [assigned]);
  assert.deepEqual(search('app-102 example:one'), [other]);
  assert.deepEqual(search('priority:low'), []);
  assert.equal(search('   '), rows);
});

test('matches assignee names, self and unassigned issues', () => {
  assert.deepEqual(search('assignee:lee'), [assigned]);
  assert.deepEqual(search('assignee:me'), [assigned]);
  assert.deepEqual(search('assignee:unassigned'), [other]);
  assert.deepEqual(searchIssues(rows, 'assignee:me', []), []);
});

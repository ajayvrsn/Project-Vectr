import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Issue, Project, Sprint } from '../src/types';
import { CreateIssueModal } from '../src/components/CreateIssueModal';

function render(source?: Issue) {
  return renderToStaticMarkup(createElement(CreateIssueModal, {
    currentProject: { name: 'Example' } as Project, users: [], epics: [],
    sprints: [{ id: 's1', name: 'Sprint 1' } as Sprint],
    onClose: () => {}, onCreateIssue: async () => true, source
  }));
}

test('duplicate form keeps estimates and description but starts in the backlog', () => {
  const html = render({ key: 'VEC-101', summary: 'Fix scrolling', description: 'On mobile', type: 'BUG',
    priority: 'HIGH', storyPoints: 0, sprintId: 's1', status: 'DONE' } as Issue);
  assert.match(html, /Copy of Fix scrolling/);
  assert.match(html, /On mobile/);
  assert.match(html, /value="BUG" selected/);
  assert.match(html, /value="HIGH" selected/);
  assert.match(html, /value="0"/);
  assert.match(html, /selected="">Unassigned/);
  assert.match(html, /selected="">Backlog/);
  assert.match(html, /Create Copy/);
  const fresh = render();
  assert.doesNotMatch(fresh, /Copy of/);
  assert.match(fresh, /selected="">Sprint 1/);
});

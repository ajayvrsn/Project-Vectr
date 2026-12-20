import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BacklogView } from '../src/components/BacklogView';
import { sprintProgress } from '../src/sprintProgress';
import type { Issue, Sprint } from '../src/types';

const done = { sprintId: 's', storyPoints: 0, status: 'DONE' } as Issue;
const pending = { sprintId: 's', storyPoints: 5, status: 'IN_REVIEW' } as Issue;

test('counts work without estimates, excludes other sprints and handles zero issues', () => {
  const rows = [done, pending, { ...done, sprintId: 's2', storyPoints: 8 }];
  assert.deepEqual(sprintProgress(rows, 's'), { done: 1, total: 2, percent: 50, completedPoints: 0, totalPoints: 5 });
  assert.equal(sprintProgress(rows, 's2').percent, 100);
  assert.equal(sprintProgress(rows, 'missing').percent, 0);
});

test('filtering all rows leaves the actual sprint progress visible', () => {
  const noop = () => {};
  const view = renderToStaticMarkup(createElement(BacklogView, {
    projectIssues: [done, pending], issues: [], sprints: [{ id: 's', name: 'July' } as Sprint],
    epics: [], users: [], onSelectIssue: noop, onUpdateIssueSprint: noop, onOpenCreateIssue: noop, onCreateSprint: noop
  }));
  assert.match(view, /July completion/);
  assert.match(view, /max="2" value="1"/);
  assert.match(view, /No issues in this sprint match your search/);
});

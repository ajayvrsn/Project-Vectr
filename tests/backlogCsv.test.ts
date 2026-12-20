import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backlogCsv } from '../src/backlogCsv';

const row = {
  key: 'DEV-101', summary: 'Fix "copy", then\npaste', type: 'TASK', priority: 'HIGH',
  status: 'BACKLOG', storyPoints: 0
} as const;

test('exports visible rows in order with readable names and quoted values', () => {
  const csv = backlogCsv([row, { ...row, key: 'DEV-102', summary: '🚀', assigneeId: 'u', epicId: 'e' }],
    [{ id: 'u', name: 'Lee, Sam' }], [{ id: 'e', summary: 'Launch' }]);
  assert.ok(csv.includes('"DEV-101","Fix ""copy"", then\npaste","TASK","HIGH","BACKLOG","0","",""\r\n"DEV-102","🚀"'));
  assert.ok(csv.endsWith('"Lee, Sam","Launch"\r\n'));
});

test('keeps formula-like text literal even after leading whitespace', () => {
  for (const summary of ['=1+2', '  +3', '-4', '@example', '\t123']) {
    assert.ok(backlogCsv([{ ...row, summary }], [], []).includes('"\'' + summary + '"'));
  }
});

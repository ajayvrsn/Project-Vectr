import assert from 'node:assert/strict';
import test from 'node:test';
import { linkedIssue } from '../src/issueLinks';

test('issue links use project keys, independently of account and invitation links', () => {
  assert.equal(linkedIssue('#issue=map-101'), 'MAP-101');
  assert.equal(linkedIssue('#issue=P1234567-2000'), 'P1234567-2000');
  for (const fragment of ['', '#invite=token', '#verify=token', '#reset=token', '#issue=MAP-101&invite=token']) {
    assert.equal(linkedIssue(fragment), null);
  }
});

test('malformed issue keys are never forwarded as API paths', () => {
  for (const value of ['', 'ABC', 'A-101/comments', 'PROJECT12-123', 'A-101?query', 'A%2F101']) {
    assert.equal(linkedIssue('#issue=' + value), '');
  }
});

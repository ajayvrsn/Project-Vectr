// Only include the workspace address and issue key, never query parameters or other tokens.
export function issueUrl(key: string) {
  return location.origin + location.pathname + '#issue=' + encodeURIComponent(key);
}

// This fragment is independent of the invite, email verification and recovery flows.
export function linkedIssue(hash: string) {
  if (!hash.startsWith('#issue=') || hash.includes('&')) return null;
  const key = hash.slice('#issue='.length);
  return /^[a-z0-9]{1,8}-[0-9]{1,16}$/i.test(key) ? key.toUpperCase() : '';
}

export function clearIssueLink() {
  if (linkedIssue(location.hash) !== null) {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

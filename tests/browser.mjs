import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const origin = 'http://127.0.0.1:3198';
const firstLink = origin + '/#issue=LAUN-101';
const server = spawn(process.execPath, ['dist/server.cjs'], {
  windowsHide: true,
  env: { ...process.env, VECTR_DB: ':memory:', PORT: '3198', HOST: '127.0.0.1', SECURE_COOKIES: 'false',
    MAIL_MODE: 'off', REGISTRATION_MODE: 'open', BETA_EMAILS: '' },
  stdio: ['ignore', 'pipe', 'inherit']
});
const errors = [];
let browser;
let page;
const button = (p, name) => p.getByRole('button', { name, exact: true });
const click = (p, name) => button(p, name).click();
const text = (p, value) => p.getByText(value, { exact: true }).first().waitFor();
const screenshot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(350);
  await p.screenshot({ path: 'data/screens/' + name + '.png' });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, name + ' overflowed');
  console.log(name);
};
async function open(width, height, url = origin) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 });
  p.setDefaultTimeout(8000);
  p.on('pageerror', err => { errors.push(err.message); console.error(err); });
  await p.goto(url);
  return p;
}
async function register(p, name) {
  await click(p, 'Create account');
  await p.locator('[name=name]').fill(name);
  await p.locator('[name=email]').fill(name + '@example.org');
  await p.locator('[name=password]').fill('example-password');
  await p.locator('button[type=submit]').click();
}

async function checkSetupDismissal(p) {
  await register(p, 'Morgan');
  await p.getByRole('alert').filter({ hasText: 'Issue unavailable' }).waitFor();
  assert.equal(await p.getByRole('dialog').count(), 0);
  assert.equal(await p.getByText('Review the mobile release').count(), 0);
  assert.equal(p.url(), origin + '/');
  await click(p, 'Dismiss');
  await text(p, 'Welcome to Vectr, Morgan');
  await click(p, 'Dark mode');
  await screenshot(p, 'phone-welcome');
  await click(p, 'Create project');
  await p.getByLabel('Project name').fill('Trail guide');
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'No issues yet');
  await screenshot(p, 'phone-setup');
  await p.setViewportSize({ width: 320, height: 740 });
  assert.ok(await p.locator('.board-guide').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click(p, 'Add your first issue');
  await p.getByLabel('Summary').fill('Choose the route');
  await p.getByLabel('Destination').selectOption({ label: 'Backlog' });
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'Choose the route');
  await click(p, 'Toggle navigation');
  await click(p, 'Board');
  await click(p.locator('.board-guide'), 'backlog');
  await text(p, 'Choose the route');
  await click(p, 'Toggle navigation');
  await click(p, 'Board');
  await click(p, 'Dismiss setup guide');
  await p.reload();
  await button(p, 'See 1 in the backlog').waitFor();
  assert.equal(await p.locator('.board-guide').count(), 0);
  await p.close();
}

async function checkIssueHistory(p) {
  const drawer = p.getByRole('dialog', { name: 'LAUN-101' });
  await drawer.waitFor();
  assert.equal(p.url(), firstLink);
  // Capture the clipboard write without changing the machine's clipboard.
  await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async url => { window.copied = url; } }
  }));
  await click(p, 'Copy issue link');
  await text(p, 'Copied');
  assert.equal(await p.evaluate(() => window.copied), firstLink);
  await p.goBack();
  await drawer.waitFor({ state: 'detached' });
  assert.equal(p.url(), origin + '/');
  await p.goForward();
  await drawer.waitFor();
  await screenshot(p, 'issue-link');
}

async function checkSignedOutLink(p) {
  await p.goto(firstLink);
  await text(p, 'Sign in to Vectr');
  assert.equal(await p.getByText('Review the mobile release').count(), 0);
  await p.locator('[name=email]').fill('Taylor@example.org');
  await p.locator('[name=password]').fill('example-password');
  const [login] = await Promise.all([
    p.waitForResponse(origin + '/api/v1/auth/login', { timeout: 30000 }),
    p.locator('button[type=submit]').click()
  ]);
  assert.equal(login.status(), 200);
  const drawer = p.getByRole('dialog', { name: 'LAUN-101' });
  await text(drawer, 'Ready for a second look');
  assert.equal(await p.getByLabel('Switch project').locator('option:checked').innerText(), 'Launch planning');
  await p.reload();
  await text(drawer, 'Ready for a second look');
  await click(p, 'Close issue');
  await drawer.waitFor({ state: 'detached' });
  assert.equal(p.url(), origin + '/');
  await p.goto(origin + '/#issue=LAUN-9999');
  await p.getByRole('alert').filter({ hasText: 'Issue unavailable' }).waitFor();
  assert.equal(await p.getByRole('dialog').count(), 0);
  await click(p, 'Dismiss');
  await click(p, 'Review the mobile release');
  await click(p, 'Close issue');
}

async function checkQuickSearch(p) {
  const palette = p.getByRole('dialog', { name: 'Quick search' });
  const input = palette.getByRole('combobox');
  await p.keyboard.press('Control+k');
  await input.fill('LAUN-101');
  await palette.getByRole('option', { name: /Review the mobile release/ }).waitFor();
  await screenshot(p, 'quick-search');
  await input.press('Enter');
  await text(p, 'Ready for a second look');
  await click(p, 'Close issue');
  await p.getByRole('dialog').waitFor({ state: 'detached' });
  await click(p, 'Quick search');
  await input.fill('impossible-query-123');
  await text(palette, 'No matches. Try an issue key or project name.');
  await input.fill('Launch planning');
  await palette.getByRole('option', { name: /Launch planning/ }).click();
  await text(p, 'Review the mobile release');
  await p.keyboard.press('Meta+k');
  await input.fill('Second project');
  await input.press('Enter');
  await text(p, 'Keep this draft');
  await p.keyboard.press('Control+k');
  await input.press('ArrowDown');
  assert.equal(await input.getAttribute('aria-activedescendant'), 'quick-1');
  await input.press('ArrowUp');
  await input.press('Enter');
  await p.getByLabel('Summary').waitFor();
  await click(p, 'Cancel');
  await click(p, 'Quick search');
  await input.press('Escape');
  await palette.waitFor({ state: 'detached' });
}

async function checkMyWork(p) {
  const api = origin + '/api/v1';
  const { user } = await (await p.request.get(api + '/auth/me')).json();
  const { projects: [launch, second] } = await (await p.request.get(api + '/projects')).json();
  await click(p, 'My Work');
  await text(p, 'No issues assigned to you');
  await click(p, 'Create an issue');
  assert.equal(await p.getByLabel('Assignee', { exact: true }).inputValue(), user.id);
  await click(p, 'Cancel');
  await click(p, 'Board');
  async function assign(project, summary, status, priority, type, storyPoints) {
    const response = await p.request.post(api + '/issues', {
      data: { projectId: project.id, summary, status, priority, type, storyPoints, assigneeId: user.id }
    });
    assert.equal(response.status(), 201);
    return (await response.json()).issue;
  }
  const bug = await assign(launch, 'Fix the sign-in redirect on mobile', 'IN_PROGRESS', 'HIGHEST', 'BUG', 3);
  const task = await assign(second, 'Update the onboarding checklist', 'IN_PROGRESS', 'MEDIUM', 'TASK', 2);
  await assign(launch, 'Review the new welcome screen', 'IN_REVIEW', 'HIGH', 'STORY', 5);
  await assign(second, 'Check keyboard navigation', 'SELECTED', 'HIGH', 'TASK', 3);
  await assign(launch, 'Write release notes', 'SELECTED', 'LOW', 'TASK', 1);
  await assign(second, 'Add project templates', 'BACKLOG', 'MEDIUM', 'STORY', 5);
  const done = await assign(launch, 'Prepare the test build', 'DONE', 'HIGH', 'TASK', 2);
  await click(p, 'My Work');
  await text(p, '6 open · 1 done');
  const rows = p.locator('.assignment');
  assert.equal(await rows.count(), 6);
  assert.ok((await rows.first().innerText()).includes(bug.key));
  await screenshot(p, 'my-work');
  await p.getByLabel('Sort within each status').selectOption('updated');
  assert.ok((await rows.first().innerText()).includes(task.key));
  await click(p, 'High priority 3');
  assert.equal(await rows.count(), 3);
  await p.getByLabel('Filter by project').selectOption(launch.id);
  assert.equal(await rows.count(), 2);
  await p.getByLabel('Search issues').fill('type:bug');
  assert.equal(await rows.count(), 1);
  await p.getByLabel('Search issues').fill('missing');
  await click(p, 'Clear filters');
  assert.equal(await rows.count(), 6);
  await click(p, 'Dark mode');
  await p.setViewportSize({ width: 390, height: 844 });
  await screenshot(p, 'phone-my-work');
  await p.setViewportSize({ width: 320, height: 740 });
  assert.ok(await p.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth));
  await p.getByLabel('Status for ' + task.key).selectOption('DONE');
  await text(p, '5 open · 2 done');
  await click(p, 'Done 2');
  await text(p, done.summary);
  await text(p, task.summary);
  assert.equal(await rows.count(), 2);
  await p.setViewportSize({ width: 1440, height: 900 });
  await click(p, 'Light mode');
  await click(p, 'Open 5');
  await p.getByText(bug.summary, { exact: true }).click();
  const dialog = p.getByRole('dialog');
  await dialog.waitFor();
  assert.equal(p.url(), origin + '/#issue=' + bug.key);
  assert.ok((await dialog.getByLabel('Sprint', { exact: true }).innerText()).includes('Sprint 1'));
  const assignee = dialog.getByLabel('Assignee', { exact: true });
  await assignee.selectOption({ label: 'River' });
  await text(p, '4 open · 2 done');
  await assignee.selectOption(user.id);
  await text(p, '5 open · 2 done');
  await assignee.selectOption({ label: 'River' });
  await click(p, 'Close issue');
  await text(p, '4 open · 2 done');
  assert.equal(await p.getByText(bug.summary, { exact: true }).count(), 0);
  assert.equal(await p.getByLabel('Switch project').inputValue(), second.id);
  await p.getByText('Write release notes', { exact: true }).click();
  await click(p, 'Duplicate issue');
  await dialog.locator('button[type=submit]').click();
  await text(p, 'Copy of Write release notes');
  assert.equal(await p.getByLabel('Switch project').inputValue(), launch.id);
}

try {
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => { throw Error('App exited early'); })]);
  mkdirSync('data/screens', { recursive: true });
  browser = await chromium.launch();
  const p = page = await open(1440, 900);
  await text(p, 'Sign in to Vectr');
  assert.equal(await p.getByText('Private beta').count(), 0);
  await screenshot(p, 'sign-in');
  await click(p, 'Pause slideshow');
  await click(p, 'Next landscape');
  await p.getByText(/02 \/ 03\s+Tide/).waitFor();
  await click(p, 'Previous landscape');
  await click(p, 'Play slideshow');
  await register(p, 'Taylor');
  await text(p, 'Welcome to Vectr, Taylor');
  await screenshot(p, 'welcome');
  await click(p, 'Create project');
  await p.getByLabel('Project name').fill('Launch planning');
  await p.getByLabel('Project key').fill('LAUN');
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'No issues yet');
  await screenshot(p, 'setup');
  await click(p, 'Add your first issue');
  assert.ok((await p.locator('#summary-hint').innerText()).includes('short title'));
  await click(p, 'Cancel');
  await click(p, 'Add issue');
  await p.getByLabel('Summary').fill('Review the mobile release');
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'Review the mobile release');
  await p.reload();
  await p.locator('.board-guide [aria-current=step]').filter({ hasText: 'Move a card' }).waitFor();
  const card = p.locator('[data-card]');
  const stage = key => p.locator('[data-stage="' + key + '"]');
  await card.dragTo(stage('IN_PROGRESS'));
  await stage('IN_PROGRESS').locator('[data-card]').waitFor();
  await p.locator('.board-guide').waitFor({ state: 'detached' });
  await click(p, 'List view');
  await click(p, 'Filter');
  await click(p, 'Bugs');
  await p.getByText('No matching cards on the board.').waitFor();
  await click(p, 'Clear filters');
  await p.keyboard.press('/');
  assert.ok(await p.getByLabel('Search issues').evaluate(el => document.activeElement === el));
  await p.keyboard.type('no such issue');
  await p.keyboard.press('Escape');
  await card.waitFor();
  await p.getByLabel('Search issues').fill('missing');
  await p.getByLabel('Filter by sprint').selectOption('none');
  await click(p, 'Reset search and filters');
  assert.equal(await p.getByLabel('Search issues').inputValue(), '');
  assert.equal(await p.getByLabel('Filter by sprint').inputValue(), '');
  await card.waitFor();
  await p.reload();
  await p.locator('.work-area.list [data-stage="IN_PROGRESS"] [data-card]').waitFor();
  await click(p, 'Board view');
  await p.getByLabel('Status for LAUN-101').selectOption('SELECTED');
  await stage('SELECTED').locator('[data-card]').waitFor();
  await p.reload();
  await click(p, 'Review the mobile release');
  await checkIssueHistory(p);
  assert.equal(await p.locator('.board-guide').count(), 0);
  await p.getByLabel('Comment', { exact: true }).fill('Ready for a second look');
  await click(p, 'Save Comment');
  await text(p, 'Ready for a second look');
  await p.getByLabel('HTTPS link').fill('https://example.org/review');
  await click(p, 'Add link');
  await text(p, 'example.org');
  p.once('dialog', prompt => prompt.accept());
  await click(p, 'Move issue to Trash');
  await p.getByRole('dialog').waitFor({ state: 'detached' });
  assert.equal(p.url(), origin + '/');
  await click(p, 'Trash');
  await button(p, 'Restore LAUN-101').waitFor();
  await screenshot(p, 'trash');
  p.once('dialog', prompt => prompt.dismiss());
  await click(p, 'Delete LAUN-101 forever');
  await click(p, 'Restore LAUN-101');
  await text(p, 'Trash is empty');
  await click(p, 'Open issue');
  await text(p, 'Ready for a second look');
  await text(p, 'example.org');
  await p.keyboard.press('Escape');
  await click(p, 'Backlog');
  await click(p, 'Create Sprint');
  await p.locator('dialog button.primary').click();
  await text(p, 'Sprint 1');
  await click(p, 'Start');
  await text(p, 'ACTIVE');
  await p.getByLabel('Sprint for LAUN-101').selectOption({ label: 'Sprint 1' });
  await text(p, '0 of 1 issues done');
  await click(p, 'Members');
  await click(p, 'Create invite link');
  const invite = await p.getByLabel('Invite link').inputValue();
  assert.ok(invite.startsWith(origin + '/#invite='));
  const phone = page = await open(390, 844, invite);
  await phone.emulateMedia({ reducedMotion: 'reduce' });
  await phone.reload();
  await button(phone, 'Play slideshow').waitFor();
  await text(phone, 'Sign in to Vectr');
  await screenshot(phone, 'phone-sign-in');
  await register(phone, 'River');
  await click(phone, 'Join project');
  await text(phone, 'Review the mobile release');
  assert.equal(await phone.locator('.board-guide').count(), 0);
  await click(phone, 'Dark mode');
  await phone.waitForFunction(() => document.documentElement.classList.contains('dark'));
  await screenshot(phone, 'phone-board');
  await phone.getByLabel('Filter by sprint').selectOption({ label: 'No sprint' });
  await click(phone, 'Create issue');
  assert.equal(await phone.getByLabel('Destination').inputValue(), 'board');
  await click(phone, 'Cancel');
  await phone.getByLabel('Filter by sprint').selectOption({ label: 'Sprint 1' });
  await click(phone, 'Add issue');
  assert.equal(await phone.getByLabel('Destination').locator('option:checked').innerText(), 'Sprint 1');
  await screenshot(phone, 'phone-create');
  await click(phone, 'Cancel');
  await click(phone, 'Review the mobile release');
  await text(phone, 'Ready for a second look');
  await screenshot(phone, 'phone-detail');
  await phone.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => { throw new Error('Permission denied'); } }
  }));
  await click(phone, 'Copy issue link');
  const manual = phone.getByLabel('Copy this link for project members');
  assert.equal(await manual.inputValue(), firstLink);
  assert.ok(await manual.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await screenshot(phone, 'phone-issue-link');
  await phone.getByLabel('Assignee', { exact: true }).selectOption({ label: 'River' });
  await click(phone, 'Close issue');
  await phone.getByLabel('Status for LAUN-101').selectOption('DONE');
  await phone.waitForFunction(() => document.querySelector('select[aria-label^="Status for"]')?.value === 'DONE');
  await text(phone, '1 of 1 issues done');
  await click(phone, 'Toggle navigation');
  await click(phone, 'Backlog');
  await text(phone, '1 of 1 issues done');
  await screenshot(phone, 'phone-backlog');
  await click(phone, 'Toggle navigation');
  await click(phone, 'Reports');
  await text(phone, '3/3 points');
  await screenshot(phone, 'phone-reports');
  await click(phone, 'Toggle navigation');
  await click(phone, 'Roadmap');
  await click(phone, 'Create Epic');
  await phone.locator('dialog input').fill('Launch checklist');
  await phone.locator('dialog button.primary').click();
  await text(phone, 'Launch checklist');
  await screenshot(phone, 'phone-roadmap');
  page = p;
  await p.reload();
  await text(p, 'Review the mobile release');
  await screenshot(p, 'board');
  await click(p, 'Review the mobile release');
  await click(p, 'Duplicate issue');
  assert.equal(p.url(), origin + '/');
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'Copy of Review the mobile release');
  const exportPromise = p.waitForEvent('download');
  await click(p, 'Export CSV');
  assert.match((await exportPromise).suggestedFilename(), /\.csv$/);
  await click(p, 'New project');
  await p.getByLabel('Project name').fill('Second project');
  await p.locator('dialog button[type=submit]').click();
  await click(p, 'Reports');
  await text(p, 'Create a sprint in Backlog to track points here.');
  await click(p, 'Board');
  assert.equal(await p.getByText('Review the mobile release').count(), 0);
  assert.equal(await p.locator('.board-guide').count(), 0);
  await click(p, 'Add issue');
  await p.getByLabel('Summary').fill('Keep this draft');
  await p.route('**/api/v1/issues', route => route.abort(), { times: 1 });
  await p.locator('dialog button[type=submit]').click();
  await p.locator('dialog [role=alert]').waitFor();
  assert.equal(await p.getByLabel('Summary').inputValue(), 'Keep this draft');
  await p.locator('dialog button[type=submit]').click();
  await text(p, 'Keep this draft');
  await checkQuickSearch(p);
  await checkMyWork(p);
  await click(p, 'API explorer');
  await click(p, 'Send REST Request');
  await text(p, 'Status 200');
  await click(p, 'Architecture');
  await text(p, 'System architecture');
  await click(p, 'Account menu');
  await click(p, 'Sign out');
  await text(p, 'Sign in to Vectr');
  await checkSignedOutLink(p);
  page = await open(390, 844, firstLink);
  await checkSetupDismissal(page);
  assert.deepEqual(errors, []);
  console.log('Desktop and mobile smoke test passed');
} catch (err) {
  if (page) {
    console.log((await page.locator('body').innerText()).slice(0, 1500));
    await page.screenshot({ path: 'data/screens/failure.png' });
  }
  throw err;
} finally {
  await browser?.close();
  server.kill();
}

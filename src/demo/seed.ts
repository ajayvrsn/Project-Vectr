import type { ActivityLog, Attachment, Comment, Epic, Issue, Project, Sprint, User } from '../types';
import { demoUser } from './identity';

const team: User[] = [demoUser, ...[
  ['ari', 'Ari Blake'], ['jon', 'Jon Bell'], ['mira', 'Mira Sen'], ['noor', 'Noor Shah']
].map(([id, name]) => ({ ...demoUser, id, name, email: '' }))];

export function members(projectId: string) {
  if (projectId === 'atlas') return team;
  if (projectId === 'notes') return team.slice(0, 3);
  return [demoUser];
}

type Card = [summary: string, status: Issue['status'], owner: string, points: number,
  sprint?: number, type?: Issue['type'], priority?: Issue['priority'], epic?: string, description?: string];

const atlas: Card[] = [
  ['Plot a route', 'DONE', 'jon', 5, 1],
  ['Mark trailheads', 'DONE', 'mira', 3, 1],
  ['Switch map styles', 'DONE', 'nora', 2, 1],
  ['Cache base maps', 'DONE', 'nora', 8, 2, 'STORY', 'HIGH', 'offline'],
  ['Search by park', 'DONE', 'ari', 3, 2],
  ['Save a route', 'DONE', 'noor', 3, 2, 'STORY', 'MEDIUM', 'routes'],
  ['Show nearby hikes', 'DONE', 'nora', 5, 3],
  ['Extend routing coverage', 'DONE', 'jon', 3, 3],
  ['Export a GPX file', 'SELECTED', 'noor', 3, 3, 'STORY', 'LOW', 'routes'],
  ['Show trail closures', 'IN_REVIEW', 'mira', 2, 3],
  ['Import a GPX trail', 'DONE', 'mira', 5, 4, 'STORY', 'HIGH', 'routes',
    'Let hikers import a GPX file and preview the path before saving the route.'],
  ['Fix offline map tiles', 'IN_PROGRESS', 'nora', 3, 4, 'BUG', 'HIGHEST', 'offline',
    'Downloaded maps show blank squares when hikers zoom in without a signal. Keep the last available tiles visible at every zoom level.'],
  ['Save routes for later', 'SELECTED', 'ari', 5, 4, 'STORY', 'HIGH', 'collections',
    'Add a bookmark to each route so hikers can build a shortlist for the weekend.'],
  ['Check trail distances', 'IN_REVIEW', 'noor', 2, 4, 'TASK', 'MEDIUM', 'routes',
    'Compare the distances on the route page with the trailhead signs. Check both miles and kilometres.'],
  ['Add elevation profiles', 'IN_PROGRESS', 'jon', 5, 4, 'STORY', 'MEDIUM', 'terrain',
    'Show the steepest climbs along each route and the total elevation gain.'],
  ['Preview the route', 'DONE', 'nora', 3, 4, 'TASK', 'LOW', 'routes',
    'Fit the full route on the map when opening a saved hike.'],
  ['Fix duplicate pins', 'IN_REVIEW', 'nora', 2, 4, 'BUG', 'HIGH', 'terrain',
    'Returning to the map from a trail detail page should show exactly one pin per waypoint.'],
  ['Write the trail guide', 'SELECTED', 'mira', 2, 4, 'TASK', 'LOW', 'collections',
    'Explain how to save a route and download a map before leaving home.'],
  ['Tag water sources', 'BACKLOG', 'ari', 3],
  ['Export route photos', 'BACKLOG', 'mira', 3],
  ['Filter by elevation', 'BACKLOG', 'jon', 3],
  ['Night maps', 'BACKLOG', 'ari', 3],
  ['Track trail repairs', 'BACKLOG', 'noor', 3]
];

const notes: Card[] = [
  ['Sync photos over Wi-Fi', 'IN_PROGRESS', 'nora', 3, 0, 'STORY', 'HIGH', 'journal',
    'Wait until a Wi-Fi connection is available before syncing full-resolution photos.'],
  ['Edit the field guide', 'SELECTED', 'nora', 3, 0, 'TASK', 'MEDIUM', 'journal'],
  ['Update icon set', 'DONE', 'nora', 3, 0, 'TASK', 'LOW'],
  ['Review trail photos', 'SELECTED', 'nora', 3, 0, 'TASK', 'LOW'],
  ['Group notes by trip', 'IN_REVIEW', 'ari', 5, 0, 'STORY', 'HIGH', 'journal'],
  ['Tag wildlife sightings', 'BACKLOG', 'jon', 2]
];

export function sampleWorkspace() {
  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 86400000).toISOString();
  const projects: Project[] = [
    { id: 'atlas', name: 'Trail Atlas', key: 'MAP', description: 'A trail map for weekend hikers.',
      leadId: demoUser.id, icon: '🌄', category: 'Software Engineering' },
    { id: 'notes', name: 'Field Notes', key: 'NOTE', description: 'Keep a journal on the trail.',
      leadId: 'ari', icon: '📓', category: 'Design' }
  ];
  const sprints: Sprint[] = ['Route planner', 'Saved hikes', 'Trail details', 'Offline navigation'].map((goal, i) => ({
    id: 's' + (i + 1), name: 'Sprint 0' + (i + 1), goal, projectId: 'atlas', status: i === 3 ? 'ACTIVE' : 'CLOSED',
    startDate: daysAgo(47 - 14 * i), endDate: daysAgo(33 - 14 * i)
  }));
  const epics: Epic[] = [
    ['routes', 'Routes', 'Plan, import and share hikes.', '#2563ab'],
    ['offline', 'Offline maps', 'Find the way back without cell coverage.', '#b8390b'],
    ['terrain', 'Terrain', 'Read elevation and landmarks on the map.', '#157359'],
    ['collections', 'Collections', 'Keep favourite hikes in one place.', '#7046b4'],
    ['journal', 'Trip journal', 'Capture memories and photos along the route.', '#157359']
  ].map(([id, summary, description, color], i) => ({
    id, summary, description, color, status: 'IN_PROGRESS', projectId: id === 'journal' ? 'notes' : 'atlas',
    key: id === 'journal' ? 'NOTE-EPIC-1' : 'MAP-EPIC-' + (i + 1)
  }));
  function cards(project: Project, rows: Card[]): Issue[] {
    return rows.map(([summary, status, assigneeId, storyPoints, sprint, type = 'TASK', priority = 'MEDIUM', epicId, description = ''], i) => {
      const key = project.key + '-' + (101 + i);
      const age = sprint ? 47 - (sprint - 1) * 14 : 3;
      return { id: key, key, summary, status, assigneeId, storyPoints, type, priority, epicId, description,
        sprintId: sprint ? 's' + sprint : undefined, projectId: project.id, reporterId: project.leadId,
        labels: [], components: [], order: 101 + i, createdAt: daysAgo(age), updatedAt: daysAgo(age - 2 - i / 100) };
    });
  }
  const issues = [...cards(projects[0], atlas), ...cards(projects[1], notes)];
  const comments: Comment[] = [
    { id: 'c1', issueId: 'MAP-112', userId: 'ari', content: 'I can reproduce this on the ridge trail at zoom level 15.', createdAt: daysAgo(2) },
    { id: 'c2', issueId: 'MAP-112', userId: 'nora', content: 'I’ll check the cached tiles in airplane mode.', createdAt: daysAgo(1) }
  ];
  const activity: ActivityLog[] = issues.map(i => ({
    id: 'created-' + i.id, issueId: i.id, userId: i.reporterId, field: 'issue', oldValue: 'New', newValue: i.key, timestamp: i.createdAt
  }));
  const counters: Record<string, number> = { MAP: 100 + atlas.length, NOTE: 100 + notes.length };
  const trash: { issue: Issue; deletedAt: string }[] = [];
  return { projects, sprints, epics, issues, activity, comments, attachments: [] as Attachment[], counters, trash };
}

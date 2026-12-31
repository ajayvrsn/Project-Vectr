import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, CircleCheck, ListChecks, Plus } from 'lucide-react';
import type { Issue, IssueStatus, Project } from '../types';
import { columns, priorityRank } from '../workflow';
import { renderPriorityIcon, renderTypeIcon } from './BoardView';

type Props = {
  assigned: Issue[];
  issues: Issue[];
  projects: Project[];
  busy: boolean;
  searching: boolean;
  clearSearch: () => void;
  onSelectIssue: (issue: Issue) => void;
  onSelectProject: (project: Project) => void;
  onUpdateIssueStatus: (id: string, status: IssueStatus) => Promise<boolean>;
  onCreate: () => void;
};

const backlog = { key: 'BACKLOG', label: 'Backlog', color: '#9574cf' } as const;
const stages = [backlog, ...columns];
const [todo, inProgress, inReview, done] = columns;
const groups = [inProgress, inReview, todo, backlog, done];

export function MyWorkView({ assigned, issues, projects, busy, searching, clearSearch, onSelectIssue,
  onSelectProject, onUpdateIssueStatus, onCreate }: Props) {
  const [tab, setTab] = useState('Open');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('priority');
  const [notice, setNotice] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const byId = new Map(projects.map(p => [p.id, p]));
  const projectId = byId.has(filter) ? filter : '';
  const matches = issues.filter(i => !projectId || i.projectId === projectId);
  const open = matches.filter(i => i.status !== 'DONE');
  const tabs = [
    { name: 'Open', items: open },
    { name: 'High priority', items: open.filter(i => priorityRank[i.priority] >= 4) },
    { name: 'Done', items: matches.filter(i => i.status === 'DONE') }
  ];
  const selected = tabs.find(t => t.name === tab).items;
  selected.sort((a, b) => (sort === 'priority' ? priorityRank[b.priority] - priorityRank[a.priority] : 0)
    || b.updatedAt.localeCompare(a.updatedAt));
  const completed = assigned.filter(i => i.status === 'DONE').length;
  const filtered = searching || !!projectId;
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(timeout);
  }, [notice]);

  async function move(issue: Issue, status: IssueStatus) {
    if (await onUpdateIssueStatus(issue.id, status)) {
      setNotice(issue.key + ' moved to ' + stages.find(s => s.key === status).label);
      requestAnimationFrame(() => {
        const row = list.current?.querySelector<HTMLSelectElement>('[data-assignment="' + issue.id + '"] select');
        const activeTab = list.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
        (row ?? activeTab)?.focus({ preventScroll: true });
      });
    }
  }

  return <div className="my-work">
    <header className="panorama">
      <h1>My Work</h1>
      <p>{assigned.length ? (assigned.length - completed) + ' open · ' + completed + ' done' : 'Assigned to you'}</p>
      {assigned.length > 0 && <div className="project-progress" role="progressbar" aria-label="Assignments completed"
        aria-valuenow={completed} aria-valuemax={assigned.length}>
        <div style={{ width: (100 * completed / assigned.length) + '%' }}/>
      </div>}
    </header>
    <div className="assignments" ref={list}>
      <div className="assignment-tools">
        <div className="assignment-tabs" role="group" aria-label="Show assignments">
          {tabs.map(t => <button key={t.name} aria-pressed={tab === t.name} onClick={() => setTab(t.name)}>
            {t.name}<span>{t.items.length}</span>
          </button>)}
        </div>
        <div className="select-shell">
          <select aria-label="Filter by project" value={projectId} onChange={e => setFilter(e.target.value)}>
            <option value="">All projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <ChevronDown/>
        </div>
        <div className="select-shell">
          <select aria-label="Sort within each status" value={sort} onChange={e => setSort(e.target.value)}>
            <option value="priority">Priority first</option>
            <option value="updated">Last updated</option>
          </select>
          <ChevronDown/>
        </div>
      </div>
      {groups.map(stage => {
        const rows = selected.filter(i => i.status === stage.key);
        return rows.length > 0 && <section key={stage.key}>
          <div className="stage-heading">
            <i style={{ background: stage.color }}/><h2>{stage.label} <span>{rows.length}</span></h2>
          </div>
          <ul className="panel">
            {rows.map(issue => {
              const project = byId.get(issue.projectId);
              return <li className="assignment" key={issue.id} data-assignment={issue.id}>
                <button className="assignment-link" onClick={() => onSelectIssue(issue)}>
                  <span className="assignment-key">{renderTypeIcon(issue.type)}{issue.key}</span>
                  <span>{issue.summary}</span>
                </button>
                {project && <button className="assignment-project truncate" title={'Open board for ' + project.name}
                  onClick={() => onSelectProject(project)}>{project.name}</button>}
                <span className="assignment-priority">{renderPriorityIcon(issue.priority)}
                  <span>{issue.priority.toLowerCase()}</span>
                </span>
                <span className="estimate">{issue.storyPoints} {issue.storyPoints === 1 ? 'pt' : 'pts'}</span>
                <div className="select-shell row-status">
                  <select aria-label={'Status for ' + issue.key} value={issue.status} disabled={busy}
                    onChange={e => move(issue, e.target.value as IssueStatus)}>
                    {stages.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                  <ChevronDown/>
                </div>
              </li>;
            })}
          </ul>
        </section>;
      })}
      {!selected.length && <div className="assignments-empty">
        {!assigned.length ? <>
          <ListChecks size={34}/>
          <h2>No issues assigned to you</h2>
          <p>Issues assigned to you in any project will appear here.</p>
          <button className="primary" onClick={onCreate}><Plus size={16}/>Create an issue</button>
        </> : <>
          <CircleCheck size={34}/>
          <h2>{filtered ? 'No matching assignments' : tab === 'Done' ? 'No completed issues yet' :
            tab === 'High priority' ? 'No high-priority issues open' : 'All caught up'}</h2>
          <button className="secondary" onClick={() => {
            clearSearch(); setFilter(''); setTab(!filtered && tab === 'Open' ? 'Done' : 'Open');
          }}>{filtered ? 'Clear filters' : tab === 'Open' ? 'Show completed issues' : 'Show open issues'}</button>
        </>}
      </div>}
    </div>
    {notice && <div role="status" className="move-note"><CircleCheck size={17}/>{notice}</div>}
  </div>;
}

import React, { useEffect, useRef, useState } from 'react';
import {
  Bug, Check, ChevronDown, ChevronsDown, ChevronsUp, ClipboardCheck, Columns3, Equal,
  Ellipsis, Funnel, Layers, List, ListTodo, Plus, SquareChartGantt, X, Zap
} from 'lucide-react';
import type { Issue, IssueStatus, IssueType, IssuePriority, Project, User, Epic, Sprint } from '../types';
import { columns, priorityRank } from '../workflow';
import { readPreference, savePreference } from '../environment';
import { Avatar } from './Avatar';

interface BoardViewProps {
  project: Project;
  issues: Issue[];
  projectIssues: Issue[];
  searching: boolean;
  clearSearch: () => void;
  dismissSetup?: () => void;
  users: User[];
  epics: Epic[];
  sprints: Sprint[];
  sprint: string;
  setSprint: (sprint: string) => void;
  currentUser: User;
  onSelectIssue: (issue: Issue) => void;
  onUpdateIssueStatus: (issueId: string, status: IssueStatus) => Promise<boolean>;
  onOpenCreateIssue: () => void;
  showBacklog: () => void;
}

type SortMode = 'default' | 'priority' | 'newest';

export function renderTypeIcon(type: IssueType) {
  const Icon = { TASK: ClipboardCheck, BUG: Bug, STORY: SquareChartGantt, EPIC: Zap, SUBTASK: ListTodo }[type] || Layers;
  return <Icon aria-label={type} size={17} strokeWidth={2.3} className={'kind-' + type}/>;
}
export function renderPriorityIcon(priority: IssuePriority) {
  const rank = priorityRank[priority];
  const Icon = rank > 3 ? ChevronsUp : rank < 3 ? ChevronsDown : Equal;
  return <Icon aria-label={priority + ' priority'} className={'priority-' + rank} size={17} strokeWidth={2.7}/>;
}

export function BoardView({ issues, projectIssues, project, searching, clearSearch, dismissSetup, users, epics, sprints, sprint, setSprint, currentUser,
  onSelectIssue, onUpdateIssueStatus, onOpenCreateIssue, showBacklog }: BoardViewProps) {
  const [mode, setMode] = useState(() => readPreference('vectr_view') === 'list' ? 'list' : 'board');
  const [assignee, setAssignee] = useState('');
  const [bugs, setBugs] = useState(false);
  const [high, setHigh] = useState(false);
  const [filters, setFilters] = useState(false);
  const [menu, setMenu] = useState('');
  const [sort, setSort] = useState<Record<string, SortMode>>({});
  const [dragging, setDragging] = useState('');
  const [target, setTarget] = useState('');
  const [notice, setNotice] = useState('');
  const area = useRef<HTMLDivElement>(null);
  const activeSprint = sprints.find(s => s.id === sprint);
  const inSprint = (issue: Issue) => !sprint || (sprint === 'none' ? !issue.sprintId : issue.sprintId === sprint);
  const total = projectIssues.filter(inSprint);
  const done = total.filter(i => i.status === 'DONE').length;
  const matches = issues.filter(i => inSprint(i) && (!bugs || i.type === 'BUG') &&
    (!high || priorityRank[i.priority] >= 4) && (!assignee || (i.assigneeId || 'none') === assignee));
  const filterCount = Number(bugs) + Number(high) + Number(!!assignee);
  const filtered = filterCount > 0;
  const pending = matches.filter(i => i.status === 'BACKLOG').length;
  const empty = !matches.some(i => i.status !== 'BACKLOG');
  const scoped = searching || filtered || !!sprint;
  const guide = dismissSetup && !scoped;
  const setupStep = projectIssues.length ? 2 : 1;

  useEffect(() => {
    if (!menu) return;
    const close = (event: PointerEvent) => {
      if (!(event.target as Element).closest('.sort-wrapper')) setMenu('');
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menu]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(''), 2800);
    return () => clearTimeout(timeout);
  }, [notice]);

  function changeMode(next: string) {
    setMode(next);
    savePreference('vectr_view', next);
  }
  function clearFilters() { setAssignee(''); setBugs(false); setHigh(false); }
  function endDrag() { setDragging(''); setTarget(''); }
  async function move(issue: Issue, status: IssueStatus) {
    endDrag();
    if (issue.status === status || !await onUpdateIssueStatus(issue.id, status)) return;
    setNotice(issue.key + ' moved to ' + (columns.find(c => c.key === status)?.label || 'Backlog'));
    requestAnimationFrame(() => {
      const card = area.current?.querySelector('[data-card="' + issue.id + '"]');
      card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      card?.querySelector('select')?.focus({ preventScroll: true });
    });
  }

  function card(issue: Issue) {
    const owner = users.find(u => u.id === issue.assigneeId);
    const epic = epics.find(e => e.id === issue.epicId);
    const planned = sprints.find(s => s.id === issue.sprintId);
    return <article key={issue.id} data-card={issue.id} className={'work-item' + (dragging === issue.id ? ' moving' : '')}
      draggable={mode === 'board'} onDragStart={e => {
        if ((e.target as HTMLElement).closest('select')) { e.preventDefault(); return; }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', issue.key);
        setDragging(issue.id);
      }} onDragEnd={endDrag} onClick={() => onSelectIssue(issue)}>
      <div className="work-key">
        {renderTypeIcon(issue.type)} {issue.key}
        <span title={issue.priority + ' priority'}>{renderPriorityIcon(issue.priority)}</span>
      </div>
      <button className="work-title">{issue.summary}</button>
      {(epic || planned || issue.labels?.length > 0) && <div className="work-context">
        {[epic?.summary, planned?.name, ...(issue.labels || [])].filter(Boolean).join(' · ')}
      </div>}
      <div className="work-meta">
        <Avatar user={owner}/>
        <span className="estimate">{issue.storyPoints} {issue.storyPoints === 1 ? 'pt' : 'pts'}</span>
        <div className="select-shell row-status" onClick={e => e.stopPropagation()}>
          <select aria-label={'Status for ' + issue.key} value={issue.status} onChange={e => move(issue, e.target.value as IssueStatus)}>
            <option value="BACKLOG">Backlog</option>
            {columns.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
          <ChevronDown/>
        </div>
      </div>
    </article>;
  }

  return <div className="board-page" id="vectr-board-view" onKeyDown={e => {
    if (e.key === 'Escape') { setMenu(''); setFilters(false); }
  }}>
    <div className="panorama">
      <h1 title={project.name}>{project.name}</h1>
      <p>{total.length ? done + ' of ' + total.length + ' issues done' :
        sprint ? 'No issues in this view' : 'No issues yet'}</p>
      {total.length > 0 && <div className="project-progress" role="progressbar" aria-label="Issues completed" aria-valuemin={0}
        aria-valuemax={total.length} aria-valuenow={done}>
        <div style={{ width: 100 * done / total.length + '%' }}/>
      </div>}
    </div>
    <div className="board-tools">
      <div className="mode-switch" role="group" aria-label="View">
        <button aria-label="Board view" aria-pressed={mode === 'board'} onClick={() => changeMode('board')}><Columns3/>Board</button>
        <button aria-label="List view" aria-pressed={mode === 'list'} onClick={() => changeMode('list')}><List/>List</button>
      </div>
      <div className="select-shell sprint-picker">
        <select aria-label="Filter by sprint" value={sprint} onChange={e => setSprint(e.target.value)}>
          <option value="">All sprints</option><option value="none">No sprint</option>
          {sprints.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}
        </select><ChevronDown/>
      </div>
      <div className="assignees">
        {users.slice(0, 5).map(u => <button key={u.id} title={'Filter by ' + u.name}
          aria-label={'Filter by ' + u.name} aria-pressed={assignee === u.id}
          onClick={() => setAssignee(assignee === u.id ? '' : u.id)}><Avatar user={u}/></button>)}
        {users.length > 5 && <button onClick={() => setFilters(true)}>+{users.length - 5}</button>}
      </div>
      <button className="secondary filter-toggle" aria-label="Filter" aria-expanded={filters}
        data-on={filtered || filters} onClick={() => setFilters(!filters)}><Funnel size={16}/><span>Filter</span>{filtered && <strong>{filterCount}</strong>}</button>
    </div>
    {filters && <div className="filter-row">
      <button aria-pressed={assignee === currentUser.id} onClick={() => setAssignee(assignee === currentUser.id ? '' : currentUser.id)}>My issues</button>
      <button aria-pressed={bugs} onClick={() => setBugs(!bugs)}>Bugs</button>
      <button aria-pressed={high} onClick={() => setHigh(!high)}>High priority</button>
      <div className="select-shell">
        <select value={assignee} aria-label="Filter by assignee" onChange={e => setAssignee(e.target.value)}>
          <option value="">All assignees</option><option value="none">Unassigned</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select><ChevronDown/>
      </div>
      <button onClick={() => { clearFilters(); setFilters(false); }}><X size={14}/>{filtered ? 'Clear filters' : 'Close'}</button>
    </div>}
    {guide && <aside className="board-guide" aria-label="Project setup">
      <ol aria-label="Setup steps">
        {['Create a project', 'Add an issue', 'Move a card'].map((step, index) => {
          return <li key={step} aria-current={setupStep === index ? 'step' : undefined}>
            <span>{index < setupStep ? <Check size={15} aria-label="Completed"/> : index + 1}</span>{step}
          </li>;
        })}
      </ol>
      <button className="icon-btn" aria-label="Dismiss setup guide" title="Dismiss setup guide" onClick={dismissSetup}>
        <X size={18}/>
      </button>
      <p>{!projectIssues.length ?
        <>Start with a task or bug. <button onClick={onOpenCreateIssue}>Add your first issue</button></> :
        empty ? <>Open an issue in the <button onClick={showBacklog}>backlog</button> and set its status to To do.</> :
        <>Choose <strong>In progress</strong> from the status menu on a card, or drag it to the next column.</>}</p>
    </aside>}
    {((empty && scoped) || (pending > 0 && !guide)) &&
      <p className="match-info" role="status">
        {empty && scoped && <>No matching cards on the board. <button onClick={() => {
          clearSearch(); clearFilters(); setFilters(false); setSprint('');
        }}>Reset search and filters</button> </>}
        {pending > 0 && <button onClick={showBacklog}>See {pending} in the backlog</button>}
      </p>}
    <div className={'work-area ' + mode} ref={area}>
      {columns.map(col => {
        const items = matches.filter(i => i.status === col.key);
        if (sort[col.key] === 'priority') items.sort((a,b) => priorityRank[b.priority] - priorityRank[a.priority]);
        if (sort[col.key] === 'newest') items.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
        return <section key={col.key} aria-label={col.label} data-stage={col.key} data-drop={target === col.key}
          onDragOver={e => {
            if (!dragging) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setTarget(col.key);
          }}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setTarget(''); }}
          onDrop={e => {
            e.preventDefault();
            const issue = matches.find(i => i.id === dragging);
            if (issue) move(issue, col.key);
          }}>
          <div className="stage-heading">
            <i style={{ background: col.color }}/>
            <h2>{col.label} <span>({items.length})</span></h2>
            <div className="sort-wrapper">
              <button className="icon-btn" aria-expanded={menu === col.key} aria-label={'Sort ' + col.label}
                onClick={() => setMenu(menu === col.key ? '' : col.key)}><Ellipsis size={18}/></button>
              {menu === col.key && <div className="panel sort-menu">
                {(['default','priority','newest'] as const).map(value =>
                  <button key={value} onClick={() => { setSort({ ...sort, [col.key]: value }); setMenu(''); }}>
                    {{ default: 'Original order', priority: 'Highest priority', newest: 'Newest first' }[value]}
                    {(sort[col.key] || 'default') === value && <Check size={15}/>}
                  </button>)}
              </div>}
            </div>
          </div>
          <div className="stage-body">
            {items.map(card)}
            {col.key === 'SELECTED' && activeSprint?.status !== 'CLOSED' &&
              <button className="secondary add-work" onClick={onOpenCreateIssue}>
                <Plus size={17}/> Add issue
              </button>}
          </div>
        </section>;
      })}
    </div>
    {notice && <div role="status" className="move-note"><Check size={16}/>{notice}</div>}
  </div>;
}

import { Avatar } from './Avatar';
import React, { useState } from 'react';
import { Download, Plus, Calendar, ChevronDown, ChevronRight } from 'lucide-react';
import { Issue, Sprint, Epic, User } from '../types';
import { sprintProgress } from '../sprintProgress';
import { downloadBacklog } from '../backlogCsv';
import { renderTypeIcon, renderPriorityIcon } from './BoardView';

interface BacklogViewProps {
  issues: Issue[];
  projectIssues: Issue[];
  sprints: Sprint[];
  epics: Epic[];
  users: User[];
  onSelectIssue: (issue: Issue) => void;
  onUpdateIssueSprint: (issueId: string, sprintId: string | undefined) => void;
  onOpenCreateIssue: () => void;
  onCreateSprint: () => void;
  onSprintStatus?: (id: string, status: Sprint['status']) => void;
}

export const BacklogView: React.FC<BacklogViewProps> = ({
  issues,
  projectIssues,
  sprints,
  epics,
  users,
  onSelectIssue,
  onUpdateIssueSprint,
  onOpenCreateIssue,
  onCreateSprint,
  onSprintStatus
}) => {
  const [collapsedSprints, setCollapsedSprints] = useState<Record<string, boolean>>({});

  const toggleSprint = (id: string) => {
    setCollapsedSprints(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const backlogIssues = issues.filter(i => !i.sprintId);

  function row(issue: Issue) {
    const assignee = users.find(u => u.id === issue.assigneeId);
    const epic = epics.find(e => e.id === issue.epicId);
    return <div key={issue.id} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-900">
      <button onClick={() => onSelectIssue(issue)} className="flex min-w-0 basis-full flex-wrap items-center gap-2 text-left text-sm sm:flex-1">
        {renderTypeIcon(issue.type)}
        <span className="tabular-nums text-sm text-[var(--muted)]">{issue.key}</span>
        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{issue.summary}</span>
      </button>
      {epic && <span className="max-w-32 truncate rounded px-2 py-1 text-sm text-white" style={{background: epic.color}}>{epic.summary}</span>}
      <span className="text-sm">{issue.status === 'SELECTED' ? 'TO DO' : issue.status?.replace('_', ' ')}</span>
      <span className="text-sm">{issue.storyPoints} pts</span>
      {renderPriorityIcon(issue.priority)}
      {assignee && <Avatar user={assignee}/>}
      {!!sprints.length && <select aria-label={'Sprint for ' + issue.key} className="field max-w-36"
        value={issue.sprintId || ''} onChange={e => onUpdateIssueSprint(issue.id, e.target.value || undefined)}>
        <option value="">{issue.sprintId ? 'To backlog' : 'Move to sprint'}</option>
        {sprints.filter(s => s.status !== 'CLOSED' || s.id === issue.sprintId).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>}
    </div>;
  }

  return (
    <div id="vectr-backlog-view" className="p-4 sm:p-6 md:p-8 h-full overflow-y-auto [overflow-wrap:anywhere]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">Backlog & sprint planning</h1>
          <p className="text-sm text-[var(--muted)]">Choose a sprint for each issue or leave it unscheduled.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onCreateSprint}
            className="secondary"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Create Sprint</span>
          </button>

          <button
            onClick={onOpenCreateIssue}
            className="primary"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Create Issue</span>
          </button>
        </div>
      </div>

      {/* Sprints List */}
      <div className="space-y-6">
        {sprints.map((sprint) => {
          const sprintIssues = issues.filter(i => i.sprintId === sprint.id);
          const { done, total, percent, completedPoints, totalPoints } = sprintProgress(projectIssues, sprint.id);
          const isCollapsed = collapsedSprints[sprint.id];

          return (
            <div
              key={sprint.id}
              className="bg-[var(--surface)] rounded-xl border border-[var(--line)] overflow-hidden shadow-xs"
            >
              {/* Sprint Header */}
              <div className="p-3 bg-[var(--wash)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]">
                  <button aria-expanded={!isCollapsed} aria-label={`Toggle ${sprint.name}`} onClick={() => toggleSprint(sprint.id)} className="text-[var(--muted)] hover:text-zinc-900 dark:hover:text-white">
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  <h2 className="font-bold text-[var(--ink)] text-sm flex items-center gap-2">
                    <span className="min-w-0">{sprint.name}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-md tabular-nums font-bold ${
                        sprint.status === 'ACTIVE'
                          ? 'bg-[var(--highlight)] text-[var(--accent)]'
                          : 'bg-zinc-200 text-zinc-700 dark:bg-[#27272A] dark:text-zinc-300'
                      }`}
                    >
                      {sprint.status}
                    </span>
                  </h2>
                  {onSprintStatus && sprint.status !== 'CLOSED' &&
                    <button className="secondary" onClick={() => onSprintStatus(sprint.id, sprint.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE')}>
                      {sprint.status === 'ACTIVE' ? 'Finish' : 'Start'}
                    </button>}
                  {sprintIssues.length !== total && (
                    <span className="text-sm text-[var(--muted)]">{sprintIssues.length} matching</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                  {/* Goal & Dates */}
                  <div className="hidden md:flex items-center gap-2 text-[var(--muted)]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(sprint.startDate).toLocaleDateString()} - {new Date(sprint.endDate).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Points breakdown */}
                  <div className="flex items-center gap-1 tabular-nums text-sm">
                    <span className="bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-md border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                      {completedPoints} pts done
                    </span>
                    <span className="bg-zinc-100 text-zinc-800 font-bold px-2 py-0.5 rounded-md border border-zinc-200 dark:bg-[#1C1C20] dark:text-white dark:border-[#2E2E36]">
                      {totalPoints} total pts
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm font-medium border-b border-[var(--line)]">
                {total ? (
                  <>
                    <span>{done} of {total} issues done</span>
                    <progress
                      className="flex-1 min-w-16 h-2 accent-[var(--sun)]"
                      aria-label={`${sprint.name} completion`}
                      max={total}
                      value={done}
                    />
                    <span className="tabular-nums">{percent}%</span>
                  </>
                ) : <span>No issues planned</span>}
              </div>

              {/* Sprint Goal Banner */}
              {sprint.goal && !isCollapsed && (
                <div className="px-4 py-2 bg-[var(--wash)] text-sm text-zinc-700 dark:text-zinc-300 border-b border-[var(--line)] font-medium">
                  <span className="font-bold text-[var(--ink)]">Sprint Goal:</span> {sprint.goal}
                </div>
              )}

              {/* Sprint Issues List */}
              {!isCollapsed && (
                <div className="divide-y divide-zinc-200/80 dark:divide-[#222226] bg-[var(--surface)]">
                  {sprintIssues.length === 0 ? (
                    <div className="p-6 text-center text-sm text-[var(--muted)]">
                      {total ? 'No issues in this sprint match your search.' : 'Move issues here from the backlog.'}
                    </div>
                  ) : (
                    sprintIssues.map(row)
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Backlog Section */}
      <div className="mt-5 bg-[var(--surface)] rounded-xl border border-[var(--line)] overflow-hidden shadow-xs">
        <div className="p-3 bg-[var(--wash)] border-b border-[var(--line)] flex flex-wrap gap-3 items-center justify-between">
          <h2 className="font-bold text-[var(--ink)] text-sm flex items-center gap-2">
            <span>Backlog & unscheduled</span>
            <span className="text-sm text-[var(--muted)] font-mono">({backlogIssues.length} issues)</span>
          </h2>
          <button
            className="ml-auto flex items-center gap-1 text-sm font-bold hover:underline disabled:opacity-50 disabled:no-underline"
            disabled={!backlogIssues.length}
            onClick={() => downloadBacklog(backlogIssues, users, epics)}
            title="Download visible backlog issues"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={onOpenCreateIssue}
            className="text-sm text-[var(--accent)] hover:underline font-bold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Issue in Backlog</span>
          </button>
        </div>

        <div className="divide-y divide-zinc-200/80 dark:divide-[#222226] bg-[var(--surface)]">
          {backlogIssues.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--muted)]">
              No backlog issues to show. Check your search or create an issue.
            </div>
          ) : (
            backlogIssues.map(row)
          )}
        </div>
      </div>
    </div>
  );
};

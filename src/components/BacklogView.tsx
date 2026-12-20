import React, { useState } from 'react';
import {
  Download,
  Plus,
  Play,
  CheckCircle2,
  Calendar,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Bookmark,
  Bug,
  CheckSquare,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Issue, Sprint, Epic, User, IssueStatus } from '../types';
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
  onCreateSprint
}) => {
  const [collapsedSprints, setCollapsedSprints] = useState<Record<string, boolean>>({});

  const toggleSprint = (id: string) => {
    setCollapsedSprints(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const backlogIssues = issues.filter(i => !i.sprintId);

  return (
    <div id="vectr-backlog-view" className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col h-full overflow-y-auto bg-[#FAFAFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Backlog & Sprint Planning</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Plan sprints, estimate story points, and organize project backlog.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onCreateSprint}
            className="px-3.5 py-1.5 bg-white hover:bg-zinc-100 text-zinc-800 dark:bg-[#18181C] dark:hover:bg-[#222228] dark:text-white dark:border-[#2E2E36] rounded-lg font-bold text-xs transition flex items-center gap-1.5 border border-zinc-200/90 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5 text-zinc-600 dark:text-[#CCFF00]" />
            <span>Create Sprint</span>
          </button>

          <button
            onClick={onOpenCreateIssue}
            className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#CCFF00] dark:text-black dark:hover:bg-[#B8E600] rounded-lg font-bold text-xs shadow-xs transition flex items-center gap-1.5"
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
              className="bg-white dark:bg-[#121215] rounded-xl border border-zinc-200/90 dark:border-[#222226] overflow-hidden shadow-xs"
            >
              {/* Sprint Header */}
              <div className="p-3 bg-zinc-100/80 dark:bg-[#18181C] border-b border-zinc-200/90 dark:border-[#222226] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button aria-expanded={!isCollapsed} aria-label={`Toggle ${sprint.name}`} onClick={() => toggleSprint(sprint.id)} className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  <h2 className="font-bold text-zinc-900 dark:text-white text-sm flex items-center gap-2">
                    <span>{sprint.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-mono font-bold ${
                        sprint.status === 'ACTIVE'
                          ? 'bg-zinc-900 text-white dark:bg-[#CCFF00] dark:text-black'
                          : 'bg-zinc-200 text-zinc-700 dark:bg-[#27272A] dark:text-zinc-300'
                      }`}
                    >
                      {sprint.status}
                    </span>
                  </h2>
                  {sprintIssues.length !== total && (
                    <span className="text-xs text-zinc-500">{sprintIssues.length} matching</span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs">
                  {/* Goal & Dates */}
                  <div className="hidden md:flex items-center gap-2 text-zinc-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {new Date(sprint.startDate).toLocaleDateString()} - {new Date(sprint.endDate).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Points breakdown */}
                  <div className="flex items-center gap-1 font-mono text-xs">
                    <span className="bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-md border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                      {completedPoints} pts done
                    </span>
                    <span className="bg-zinc-100 text-zinc-800 font-bold px-2 py-0.5 rounded-md border border-zinc-200 dark:bg-[#1C1C20] dark:text-white dark:border-[#2E2E36]">
                      {totalPoints} total pts
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-xs font-medium border-b border-zinc-200/70 dark:border-zinc-800">
                {total ? (
                  <>
                    <span>{done} of {total} issues done</span>
                    <progress
                      className="flex-1 min-w-16 h-2 accent-emerald-600 dark:accent-[#CCFF00]"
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
                <div className="px-4 py-2 bg-zinc-50 dark:bg-[#161619] text-xs text-zinc-700 dark:text-zinc-300 border-b border-zinc-200/90 dark:border-[#222226] font-medium">
                  <span className="font-bold text-zinc-900 dark:text-white">Sprint Goal:</span> {sprint.goal}
                </div>
              )}

              {/* Sprint Issues List */}
              {!isCollapsed && (
                <div className="divide-y divide-zinc-200/80 dark:divide-[#222226] bg-white dark:bg-[#121215]">
                  {sprintIssues.length === 0 ? (
                    <div className="p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                      {total ? 'No issues in this sprint match your search.' : 'Move issues here from the backlog.'}
                    </div>
                  ) : (
                    sprintIssues.map((issue) => {
                      const assignee = users.find(u => u.id === issue.assigneeId);
                      const epic = epics.find(e => e.id === issue.epicId);

                      return (
                        <div
                          key={issue.id}
                          onClick={() => onSelectIssue(issue)}
                          className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#1A1A1E] transition cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {renderTypeIcon(issue.type)}
                            <span className="font-mono text-xs font-bold text-zinc-500 dark:text-zinc-400 w-24 shrink-0">{issue.key}</span>
                            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-zinc-700 dark:group-hover:text-[#CCFF00]">
                              {issue.summary}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {/* Epic Tag */}
                            {epic && (
                              <span
                                className="text-[10px] font-bold text-white px-2 py-0.5 rounded-md font-mono shadow-2xs"
                                style={{ backgroundColor: epic.color }}
                              >
                                {epic.summary}
                              </span>
                            )}

                            {/* Move to Backlog Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateIssueSprint(issue.id, undefined);
                              }}
                              className="opacity-0 group-hover:opacity-100 text-[10px] bg-zinc-100 hover:bg-zinc-200 text-zinc-800 dark:bg-[#222228] dark:hover:bg-[#2A2A32] dark:text-zinc-200 font-semibold px-2 py-1 rounded-md transition flex items-center gap-1 border border-zinc-200 dark:border-[#2E2E36]"
                              title="Move to Backlog"
                            >
                              <span>To Backlog</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>

                            {/* Status */}
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                issue.status === 'DONE'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                  : issue.status === 'IN_PROGRESS'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
                                  : 'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                              }`}
                            >
                              {issue.status}
                            </span>

                            {/* Story Points */}
                            <span className="font-mono text-xs font-bold bg-zinc-100 dark:bg-[#1C1C20] px-2 py-0.5 rounded-md text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-[#2E2E36]">
                              {issue.storyPoints}
                            </span>

                            {/* Priority */}
                            {renderPriorityIcon(issue.priority)}

                            {/* Assignee */}
                            {assignee ? (
                              <img
                                src={assignee.avatar}
                                alt={assignee.name}
                                className="w-5 h-5 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
                              />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] flex items-center justify-center text-zinc-500 dark:text-zinc-400">
                                ?
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Backlog Section */}
      <div className="mt-8 bg-white dark:bg-[#121215] rounded-xl border border-zinc-200/90 dark:border-[#222226] overflow-hidden shadow-xs">
        <div className="p-3 bg-zinc-100/80 dark:bg-[#18181C] border-b border-zinc-200/90 dark:border-[#222226] flex flex-wrap gap-3 items-center justify-between">
          <h2 className="font-bold text-zinc-900 dark:text-white text-sm flex items-center gap-2">
            <span>Backlog</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">({backlogIssues.length} issues)</span>
          </h2>
          <button
            className="ml-auto flex items-center gap-1 text-xs font-bold hover:underline disabled:opacity-50 disabled:no-underline"
            disabled={!backlogIssues.length}
            onClick={() => downloadBacklog(backlogIssues, users, epics)}
            title="Download visible backlog issues"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={onOpenCreateIssue}
            className="text-xs text-zinc-900 dark:text-[#CCFF00] hover:underline font-bold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Issue in Backlog</span>
          </button>
        </div>

        <div className="divide-y divide-zinc-200/80 dark:divide-[#222226] bg-white dark:bg-[#121215]">
          {backlogIssues.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No backlog issues to show. Check your search or create an issue.
            </div>
          ) : (
            backlogIssues.map((issue) => {
              const assignee = users.find(u => u.id === issue.assigneeId);
              const epic = epics.find(e => e.id === issue.epicId);

              return (
                <div
                  key={issue.id}
                  onClick={() => onSelectIssue(issue)}
                  className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-[#1A1A1E] transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {renderTypeIcon(issue.type)}
                    <span className="font-mono text-xs font-bold text-zinc-500 dark:text-zinc-400 w-24 shrink-0">{issue.key}</span>
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-zinc-700 dark:group-hover:text-[#CCFF00]">
                      {issue.summary}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {/* Epic Tag */}
                    {epic && (
                      <span
                        className="text-[10px] font-bold text-white px-2 py-0.5 rounded-md font-mono shadow-2xs"
                        style={{ backgroundColor: epic.color }}
                      >
                        {epic.summary}
                      </span>
                    )}

                    {/* Quick Move to Active Sprint */}
                    {sprints.length > 0 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateIssueSprint(issue.id, sprints[0].id);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-[10px] bg-zinc-100 hover:bg-zinc-200 text-zinc-800 dark:bg-[#222228] dark:hover:bg-[#2A2A32] dark:text-[#CCFF00] font-semibold px-2 py-1 rounded-md transition flex items-center gap-1 border border-zinc-200 dark:border-[#2E2E36]"
                        title="Move to Active Sprint"
                      >
                        <span>Move to {sprints[0].name.split('-')[0]}</span>
                      </button>
                    )}

                    {/* Story Points */}
                    <span className="font-mono text-xs font-bold bg-zinc-100 dark:bg-[#1C1C20] px-2 py-0.5 rounded-md text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-[#2E2E36]">
                      {issue.storyPoints}
                    </span>

                    {/* Priority */}
                    {renderPriorityIcon(issue.priority)}

                    {/* Assignee */}
                    {assignee ? (
                      <img src={assignee.avatar} alt={assignee.name} className="w-5 h-5 rounded-full object-cover border border-zinc-200 dark:border-zinc-700" />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] flex items-center justify-center text-zinc-500">
                        ?
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  CheckSquare,
  Bug,
  Bookmark,
  Layers,
  ArrowUp,
  ArrowDown,
  Minus,
  AlertTriangle,
  User as UserIcon,
  Filter,
  Plus,
  Clock,
  ChevronRight,
  MoreHorizontal,
  Flame
} from 'lucide-react';
import { Issue, IssueStatus, IssueType, IssuePriority, User, Epic, Sprint } from '../types';

interface BoardViewProps {
  issues: Issue[];
  users: User[];
  epics: Epic[];
  sprints: Sprint[];
  currentUser: User;
  onSelectIssue: (issue: Issue) => void;
  onUpdateIssueStatus: (issueId: string, newStatus: IssueStatus) => void;
  onOpenCreateIssue: () => void;
}

const STATUS_COLUMNS: { key: IssueStatus; label: string; color: string; border: string }[] = [
  { key: 'SELECTED', label: 'TO DO', color: 'bg-slate-100 text-slate-700', border: 'border-slate-300' },
  { key: 'IN_PROGRESS', label: 'IN PROGRESS', color: 'bg-blue-50 text-blue-800', border: 'border-blue-300' },
  { key: 'IN_REVIEW', label: 'IN REVIEW', color: 'bg-purple-50 text-purple-800', border: 'border-purple-300' },
  { key: 'DONE', label: 'DONE', color: 'bg-emerald-50 text-emerald-800', border: 'border-emerald-300' }
];

export const renderTypeIcon = (type: IssueType) => {
  switch (type) {
    case 'BUG':
      return <Bug className="w-3.5 h-3.5 text-red-600 fill-red-100" title="Bug" />;
    case 'STORY':
      return <Bookmark className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" title="Story" />;
    case 'TASK':
      return <CheckSquare className="w-3.5 h-3.5 text-blue-600" title="Task" />;
    case 'EPIC':
      return <Layers className="w-3.5 h-3.5 text-purple-600 fill-purple-100" title="Epic" />;
    default:
      return <CheckSquare className="w-3.5 h-3.5 text-slate-500" />;
  }
};

export const renderPriorityIcon = (priority: IssuePriority) => {
  switch (priority) {
    case 'HIGHEST':
      return <Flame className="w-3.5 h-3.5 text-red-600 fill-red-500" title="Highest Priority" />;
    case 'HIGH':
      return <ArrowUp className="w-3.5 h-3.5 text-red-500 font-bold" title="High Priority" />;
    case 'MEDIUM':
      return <Minus className="w-3.5 h-3.5 text-amber-500 font-bold" title="Medium Priority" />;
    case 'LOW':
      return <ArrowDown className="w-3.5 h-3.5 text-blue-500" title="Low Priority" />;
    case 'LOWEST':
      return <ArrowDown className="w-3.5 h-3.5 text-slate-400" title="Lowest Priority" />;
  }
};

export const BoardView: React.FC<BoardViewProps> = ({
  issues,
  users,
  epics,
  sprints,
  currentUser,
  onSelectIssue,
  onUpdateIssueStatus,
  onOpenCreateIssue
}) => {
  const [filterOnlyMine, setFilterOnlyMine] = useState(false);
  const [filterBugsOnly, setFilterBugsOnly] = useState(false);
  const [filterHighestPriority, setFilterHighestPriority] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState<string | null>(null);

  // Filtered Issues
  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (filterOnlyMine && issue.assigneeId !== currentUser.id) return false;
      if (filterBugsOnly && issue.type !== 'BUG') return false;
      if (filterHighestPriority && issue.priority !== 'HIGHEST' && issue.priority !== 'HIGH') return false;
      if (selectedAssignee && issue.assigneeId !== selectedAssignee) return false;
      return true;
    });
  }, [issues, filterOnlyMine, filterBugsOnly, filterHighestPriority, selectedAssignee, currentUser.id]);

  const activeSprint = sprints.find(s => s.status === 'ACTIVE') || sprints[0];

  return (
    <div id="vectr-board-view" className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col h-full overflow-y-auto bg-[#FAFAFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      {/* Breadcrumbs Nav */}
      <nav className="text-xs text-zinc-500 dark:text-zinc-400 mb-2 font-medium">
        Projects / {activeSprint ? activeSprint.name : 'Active Board'} / Kanban Board
      </nav>

      {/* Header Title & Sprint Badge */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-3">
          <span>Kanban Board</span>
          {activeSprint && (
            <span className="text-xs bg-zinc-100 text-zinc-800 dark:bg-[#1C1C20] dark:text-[#CCFF00] font-bold px-2.5 py-0.5 rounded-md border border-zinc-200 dark:border-[#2A2A30]">
              {activeSprint.name}
            </span>
          )}
        </h1>
      </div>

      {/* Filter Controls Bar */}
      <div className="flex flex-wrap items-center gap-4 mb-8">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilterOnlyMine(!filterOnlyMine)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition border ${
              filterOnlyMine 
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-[#CCFF00] dark:text-black dark:border-[#CCFF00]' 
                : 'text-zinc-700 bg-white hover:bg-zinc-100 border-zinc-200 dark:text-zinc-300 dark:bg-[#141416] dark:border-[#27272A] dark:hover:bg-[#1E1E22]'
            }`}
          >
            Only My Issues
          </button>

          <button
            onClick={() => setFilterBugsOnly(!filterBugsOnly)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition border ${
              filterBugsOnly 
                ? 'bg-red-600 text-white border-red-600 dark:bg-red-500 dark:text-white' 
                : 'text-zinc-700 bg-white hover:bg-zinc-100 border-zinc-200 dark:text-zinc-300 dark:bg-[#141416] dark:border-[#27272A] dark:hover:bg-[#1E1E22]'
            }`}
          >
            Bugs Only
          </button>

          <button
            onClick={() => setFilterHighestPriority(!filterHighestPriority)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition border ${
              filterHighestPriority 
                ? 'bg-amber-600 text-white border-amber-600 dark:bg-[#CCFF00] dark:text-black dark:border-[#CCFF00]' 
                : 'text-zinc-700 bg-white hover:bg-zinc-100 border-zinc-200 dark:text-zinc-300 dark:bg-[#141416] dark:border-[#27272A] dark:hover:bg-[#1E1E22]'
            }`}
          >
            High Priority
          </button>
        </div>

        <div className="h-6 border-l border-zinc-200 dark:border-[#27272A] hidden sm:block"></div>

        {/* User Avatars Stack */}
        <div className="flex items-center -space-x-2">
          {users.map((u) => (
            <button
              key={u.id}
              onClick={() => setSelectedAssignee(selectedAssignee === u.id ? null : u.id)}
              className={`relative transition transform hover:scale-105 ${
                selectedAssignee === u.id ? 'ring-2 ring-zinc-900 dark:ring-[#CCFF00] rounded-full z-10' : 'opacity-90 hover:opacity-100'
              }`}
              title={`Filter by ${u.name}`}
            >
              <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full object-cover border-2 border-white dark:border-zinc-900 shadow-xs" />
            </button>
          ))}
        </div>

        {(filterOnlyMine || filterBugsOnly || filterHighestPriority || selectedAssignee) && (
          <button
            onClick={() => {
              setFilterOnlyMine(false);
              setFilterBugsOnly(false);
              setFilterHighestPriority(false);
              setSelectedAssignee(null);
            }}
            className="text-xs text-zinc-900 dark:text-[#CCFF00] hover:underline font-bold"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Board Columns Grid / Horizontal Swipe on Mobile */}
      <div className="flex-1 flex overflow-x-auto snap-x snap-mandatory gap-4 items-start pb-6 md:grid md:grid-cols-2 xl:grid-cols-4 md:overflow-x-visible no-scrollbar">
        {STATUS_COLUMNS.map((col) => {
          const colIssues = filteredIssues.filter((i) => i.status === col.key);
          const totalPoints = colIssues.reduce((acc, curr) => acc + (curr.storyPoints || 0), 0);

          return (
            <div
              key={col.key}
              className="bg-zinc-100/90 dark:bg-[#121215] rounded-xl p-3 flex flex-col min-h-[480px] sm:min-h-[520px] w-[85vw] max-w-[320px] md:w-auto snap-center shrink-0 md:shrink md:min-w-0 border border-zinc-200/90 dark:border-[#222226]"
            >
              {/* Column Header */}
              <div className="text-xs font-bold text-zinc-600 dark:text-zinc-400 px-1 py-2 uppercase tracking-wider flex items-center justify-between mb-2">
                <span>
                  {col.label} <span className="ml-1 font-semibold opacity-70">({colIssues.length})</span>
                </span>
                {totalPoints > 0 && <span className="text-[11px] font-mono font-extrabold text-zinc-700 bg-white dark:text-[#CCFF00] dark:bg-[#1C1C20] px-2 py-0.5 rounded-md border border-zinc-200 dark:border-[#2E2E36] shadow-2xs">{totalPoints} pts</span>}
              </div>

              {/* Column Cards Container */}
              <div className="space-y-2.5 flex-1 overflow-y-auto pr-0.5">
                {colIssues.length === 0 ? (
                  <div className="text-center py-12 text-xs text-zinc-400 dark:text-zinc-500 border border-dashed border-zinc-200 dark:border-[#222226] rounded-xl p-4 bg-white/60 dark:bg-[#161619]">
                    No items in {col.label.toLowerCase()}
                  </div>
                ) : (
                  colIssues.map((issue) => {
                    const assignee = users.find((u) => u.id === issue.assigneeId);
                    const epic = epics.find((e) => e.id === issue.epicId);

                    return (
                      <div
                        key={issue.id}
                        onClick={() => onSelectIssue(issue)}
                        className="bg-white dark:bg-[#18181C] p-3.5 rounded-xl shadow-xs border border-zinc-200/80 dark:border-[#2A2A30] hover:border-zinc-300 dark:hover:bg-[#222228] hover:shadow-md cursor-pointer transition flex flex-col group text-zinc-900 dark:text-zinc-100"
                      >
                        {/* Epic Tag */}
                        {epic && (
                          <div className="mb-2">
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded text-white font-mono"
                              style={{ backgroundColor: epic.color }}
                            >
                              {epic.summary}
                            </span>
                          </div>
                        )}

                        {/* Issue Title / Summary */}
                        <p className={`text-sm text-[#172B4D] dark:text-white mb-3 leading-snug font-medium ${issue.status === 'DONE' ? 'line-through opacity-60' : ''}`}>
                          {issue.summary}
                        </p>

                        {/* Card Labels */}
                        {issue.labels && issue.labels.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-3">
                            {issue.labels.map((lbl) => (
                              <span
                                key={lbl}
                                className="text-[10px] bg-[#EBECF0] dark:bg-[#222228] text-[#42526E] dark:text-zinc-300 font-semibold px-2 py-0.5 rounded border dark:border-[#2E2E36]"
                              >
                                {lbl}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Bottom Metadata */}
                        <div className="flex items-center justify-between pt-2.5 border-t border-[#DFE1E6] dark:border-[#27272A]">
                          <div className="flex items-center space-x-2">
                            {renderTypeIcon(issue.type)}
                            <span className="text-[11px] font-bold text-[#5E6C84] dark:text-zinc-400 font-mono">{issue.key}</span>
                          </div>

                          <div className="flex items-center space-x-2">
                            {issue.storyPoints > 0 && (
                              <span className="text-[10px] font-extrabold bg-[#EBECF0] dark:bg-[#222228] text-[#172B4D] dark:text-[#CCFF00] px-2 py-0.5 rounded-full border border-[#DFE1E6] dark:border-[#2E2E36]">
                                {issue.storyPoints}
                              </span>
                            )}

                            {renderPriorityIcon(issue.priority)}

                            {/* Status Switch Selector */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="opacity-0 group-hover:opacity-100 transition"
                            >
                              <select
                                value={issue.status}
                                onChange={(e) => onUpdateIssueStatus(issue.id, e.target.value as IssueStatus)}
                                className="text-[10px] bg-white dark:bg-[#222228] border border-[#DFE1E6] dark:border-[#2E2E36] rounded px-1.5 py-0.5 text-[#172B4D] dark:text-white font-semibold cursor-pointer"
                              >
                                <option value="BACKLOG">Backlog</option>
                                <option value="SELECTED">To Do</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="IN_REVIEW">In Review</option>
                                <option value="DONE">Done</option>
                              </select>
                            </div>

                            {/* Assignee Avatar */}
                            {assignee ? (
                              <img
                                src={assignee.avatar}
                                alt={assignee.name}
                                className="w-6 h-6 rounded-full object-cover border border-[#DFE1E6]"
                                title={`Assigned to ${assignee.name}`}
                              />
                            ) : (
                              <div
                                className="w-6 h-6 rounded-full bg-[#EBECF0] flex items-center justify-center text-[10px] text-[#5E6C84] font-bold"
                                title="Unassigned"
                              >
                                ?
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

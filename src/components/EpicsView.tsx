import React from 'react';
import { Layers, Plus } from 'lucide-react';
import { Epic, Issue, Project } from '../types';
import { renderTypeIcon } from './BoardView';

interface EpicsViewProps {
  epics: Epic[];
  issues: Issue[];
  currentProject: Project;
  onSelectIssue: (issue: Issue) => void;
  onCreateEpic: () => void;
}

export const EpicsView: React.FC<EpicsViewProps> = ({
  epics,
  issues,
  currentProject,
  onSelectIssue,
  onCreateEpic
}) => {
  return (
    <div id="vectr-epics-view" className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col h-full overflow-y-auto [overflow-wrap:anywhere]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">Roadmap & epics</h1>
          <p className="text-sm text-[var(--muted)]">Group related issues and track completed story points.</p>
        </div>

        <button
          onClick={onCreateEpic}
          className="primary"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Create Epic</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {!epics.length && <p className="panel p-6 text-sm">Create an epic, then choose it under Epic link when creating or editing an issue.</p>}
        {epics.map((epic) => {
          const childIssues = issues.filter(i => i.epicId === epic.id);
          const totalPoints = childIssues.reduce((acc, curr) => acc + (curr.storyPoints || 0), 0);
          const completedPoints = childIssues
            .filter(i => i.status === 'DONE')
            .reduce((acc, curr) => acc + (curr.storyPoints || 0), 0);
          const progressPercent = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;

          return (
            <div
              key={epic.id}
              className="bg-[var(--surface)] rounded-xl border border-[var(--line)] overflow-hidden shadow-xs"
            >
              <div className="p-5 bg-[var(--wash)] border-b border-[var(--line)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-lg text-white font-bold flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: epic.color }}
                  >
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="tabular-nums text-sm font-bold text-[var(--muted)]">{epic.key}</span>
                      <span className="text-xs bg-[var(--wash)] text-[var(--accent)] font-bold px-2 py-0.5 rounded-md tabular-nums border border-[var(--line)]">
                        {epic.status.replaceAll('_', ' ')}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-[var(--ink)]">{epic.summary}</h2>
                    <p className="text-sm text-[var(--muted)] mt-0.5">{epic.description}</p>
                  </div>
                </div>

                {/* Progress Bar & Stats */}
                <div className="w-full md:w-64 bg-[var(--wash)] p-3 rounded-xl border border-[var(--line)] shrink-0">
                  <div className="flex items-center justify-between text-sm font-semibold mb-1">
                    <span className="text-zinc-700 dark:text-zinc-300">Progress</span>
                    <span className="tabular-nums text-[var(--accent)] font-bold">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 bg-zinc-200 dark:bg-[#222228] rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full transition-all duration-500 rounded-full"
                      style={{ width: `${progressPercent}%`, backgroundColor: epic.color }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--muted)] font-mono">
                    <span>{childIssues.length} child issues</span>
                    <span>{completedPoints}/{totalPoints} pts done</span>
                  </div>
                </div>
              </div>

              {/* Child Issues Grid */}
              <div className="p-4 bg-[var(--wash)]">
                <div className="text-sm font-bold text-[var(--muted)] tracking-tight mb-3">
                  Linked issues
                </div>

                {childIssues.length === 0 ? (
                  <div className="p-4 text-center text-sm text-[var(--muted)] bg-[var(--surface)] rounded-xl border border-dashed border-[var(--line)]">
                    Choose this epic in an issue to see it here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {childIssues.map((issue) => (
                      <div
                        key={issue.id}
                        role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onSelectIssue(issue); }}
                        onClick={() => onSelectIssue(issue)}
                        className="p-3 bg-[var(--surface)] rounded-lg border border-[var(--line)] hover:bg-[#F4F5F7] dark:hover:bg-[#222228] transition cursor-pointer flex flex-wrap items-center justify-between gap-3 shadow-2xs group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {renderTypeIcon(issue.type)}
                          <span className="tabular-nums text-sm font-bold text-[var(--muted)]">{issue.key}</span>
                          <span className="text-sm font-semibold text-[var(--ink)] truncate group-hover:text-[var(--accent)] dark:group-hover:text-[var(--accent)]">
                            {issue.summary}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-bold px-1.5 py-0.5 rounded border ${
                              issue.status === 'DONE'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-[#EBECF0] text-[#172B4D] border-[#DFE1E6] dark:bg-[#222228] dark:text-zinc-200 dark:border-[#2E2E36]'
                            }`}
                          >
                            {issue.status === 'SELECTED' ? 'TO DO' : issue.status.replaceAll('_', ' ')}
                          </span>
                          <span className="tabular-nums text-sm font-bold bg-[#EBECF0] text-[#172B4D] dark:bg-[#222228] dark:text-[var(--accent)] px-1.5 py-0.5 rounded border border-[var(--line)]">
                            {issue.storyPoints} pts
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

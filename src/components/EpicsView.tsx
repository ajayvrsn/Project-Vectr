import React from 'react';
import { Layers, Plus, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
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
    <div id="vectr-epics-view" className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col h-full overflow-y-auto bg-[#FAFAFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Roadmap & Epics</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Track high-level strategic epics, milestones, and child story completion.</p>
        </div>

        <button
          onClick={onCreateEpic}
          className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#CCFF00] dark:text-black dark:hover:bg-[#B8E600] rounded-lg font-bold text-xs shadow-xs transition flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Create Epic</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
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
              className="bg-white dark:bg-[#121215] rounded-xl border border-zinc-200/90 dark:border-[#222226] overflow-hidden shadow-xs"
            >
              <div className="p-5 bg-zinc-50/50 dark:bg-[#18181C] border-b border-zinc-200/90 dark:border-[#27272A] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-lg text-white font-bold flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: epic.color }}
                  >
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-zinc-500 dark:text-zinc-400">{epic.key}</span>
                      <span className="text-[10px] bg-zinc-100 dark:bg-[#222228] text-zinc-800 dark:text-[#CCFF00] font-bold px-2 py-0.5 rounded-md font-mono border border-zinc-200 dark:border-[#2E2E36]">
                        {epic.status}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-zinc-900 dark:text-white">{epic.summary}</h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{epic.description}</p>
                  </div>
                </div>

                {/* Progress Bar & Stats */}
                <div className="w-full md:w-64 bg-zinc-100/80 dark:bg-[#121215] p-3 rounded-xl border border-zinc-200/80 dark:border-[#222226] shrink-0">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="text-zinc-700 dark:text-zinc-300">Progress</span>
                    <span className="font-mono text-zinc-900 dark:text-[#CCFF00] font-bold">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 bg-zinc-200 dark:bg-[#222228] rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full transition-all duration-500 rounded-full"
                      style={{ width: `${progressPercent}%`, backgroundColor: epic.color }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                    <span>{childIssues.length} child issues</span>
                    <span>{completedPoints}/{totalPoints} pts done</span>
                  </div>
                </div>
              </div>

              {/* Child Issues Grid */}
              <div className="p-4 bg-zinc-50/30 dark:bg-[#121215]">
                <div className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
                  Associated Child Stories & Tasks
                </div>

                {childIssues.length === 0 ? (
                  <div className="p-4 text-center text-xs text-zinc-400 dark:text-zinc-500 bg-white dark:bg-[#18181C] rounded-xl border border-dashed border-zinc-200 dark:border-[#27272A]">
                    No child issues linked to this epic yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {childIssues.map((issue) => (
                      <div
                        key={issue.id}
                        onClick={() => onSelectIssue(issue)}
                        className="p-3 bg-white dark:bg-[#18181C] rounded-lg border border-[#DFE1E6] dark:border-[#2A2A30] hover:bg-[#F4F5F7] dark:hover:bg-[#222228] transition cursor-pointer flex items-center justify-between gap-3 shadow-2xs group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {renderTypeIcon(issue.type)}
                          <span className="font-mono text-xs font-bold text-[#5E6C84] dark:text-zinc-400">{issue.key}</span>
                          <span className="text-xs font-semibold text-[#172B4D] dark:text-zinc-100 truncate group-hover:text-[#0052CC] dark:group-hover:text-[#CCFF00]">
                            {issue.summary}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                              issue.status === 'DONE'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-[#EBECF0] text-[#172B4D] border-[#DFE1E6] dark:bg-[#222228] dark:text-zinc-200 dark:border-[#2E2E36]'
                            }`}
                          >
                            {issue.status}
                          </span>
                          <span className="font-mono text-xs font-bold bg-[#EBECF0] text-[#172B4D] dark:bg-[#222228] dark:text-[#CCFF00] px-1.5 py-0.5 rounded border border-[#DFE1E6] dark:border-[#2E2E36]">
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

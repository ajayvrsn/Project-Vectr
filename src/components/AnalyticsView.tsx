import React, { useEffect, useState } from 'react';
import { BarChart2, TrendingUp, CheckCircle, Bug, Flame, ShieldAlert, Award } from 'lucide-react';
import { SystemStats } from '../types';

export const AnalyticsView: React.FC = () => {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/analytics/stats')
      .then(res => res.json())
      .then(data => {
        setStats(data.stats);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="p-8 text-center text-[#5E6C84] dark:text-[#CCFF00] animate-pulse font-mono text-sm">
        Loading Sprint Velocity & Analytics Metrics...
      </div>
    );
  }

  return (
    <div id="vectr-analytics-view" className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col h-full overflow-y-auto bg-[#FAFAFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Reports & Sprint Velocity</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Agile performance metrics, story points completion rate, and bug health.</p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 bg-white dark:bg-[#18181C] rounded-xl border border-zinc-200/90 dark:border-[#2A2A30] shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Total Issues</div>
            <div className="text-2xl font-extrabold text-zinc-900 dark:text-white font-mono">{stats.totalIssues}</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-[#222228] text-zinc-900 dark:text-[#CCFF00] flex items-center justify-center border border-zinc-200 dark:border-[#2E2E36]">
            <BarChart2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-[#18181C] rounded-xl border border-zinc-200/90 dark:border-[#2A2A30] shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Completed Story Pts</div>
            <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono">{stats.completedStoryPoints}</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-[#18181C] rounded-xl border border-zinc-200/90 dark:border-[#2A2A30] shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Open Bugs</div>
            <div className="text-2xl font-extrabold text-red-600 dark:text-red-400 font-mono">{stats.openBugs}</div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-950/80 text-red-600 dark:text-red-400 flex items-center justify-center border border-red-200 dark:border-red-800">
            <Bug className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-[#18181C] rounded-xl border border-[#DFE1E6] dark:border-[#2A2A30] shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-[#5E6C84] dark:text-zinc-400 uppercase tracking-wider mb-1">Avg Velocity</div>
            <div className="text-2xl font-extrabold text-[#0052CC] dark:text-[#CCFF00] font-mono">20.5 <span className="text-xs text-[#5E6C84] dark:text-zinc-400 font-sans">pts/sprint</span></div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#EBECF0] dark:bg-[#222228] text-[#0052CC] dark:text-[#CCFF00] flex items-center justify-center border border-[#DFE1E6] dark:border-[#2E2E36]">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Velocity Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="p-5 bg-white dark:bg-[#18181C] rounded-xl border border-[#DFE1E6] dark:border-[#2A2A30] shadow-2xs">
          <h2 className="text-sm font-bold text-[#172B4D] dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#0052CC] dark:text-[#CCFF00]" />
            <span>Sprint Velocity Chart (Planned vs Completed)</span>
          </h2>

          <div className="space-y-4 pt-2">
            {stats.velocityPerSprint.map((s) => (
              <div key={s.sprintName}>
                <div className="flex justify-between text-xs font-semibold text-[#172B4D] dark:text-zinc-200 mb-1">
                  <span>{s.sprintName}</span>
                  <span className="font-mono text-[#5E6C84] dark:text-zinc-400">{s.completed}/{s.planned} points</span>
                </div>
                <div className="w-full h-3 bg-[#EBECF0] dark:bg-[#222228] rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-600 dark:bg-[#CCFF00] transition-all duration-500"
                    style={{ width: `${(s.completed / s.planned) * 100}%` }}
                    title={`Completed: ${s.completed} pts`}
                  />
                  <div
                    className="h-full bg-[#DFE1E6] dark:bg-[#2A2A30] transition-all duration-500"
                    style={{ width: `${((s.planned - s.completed) / s.planned) * 100}%` }}
                    title={`Remaining: ${s.planned - s.completed} pts`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Status Distribution */}
        <div className="p-5 bg-white dark:bg-[#18181C] rounded-xl border border-[#DFE1E6] dark:border-[#2A2A30] shadow-2xs">
          <h2 className="text-sm font-bold text-[#172B4D] dark:text-white mb-4 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-emerald-600 dark:text-[#CCFF00]" />
            <span>Issues Distribution by Workflow Status</span>
          </h2>

          <div className="space-y-3">
            {Object.entries(stats.distributionByStatus).map(([status, count]) => {
              const numCount = Number(count) || 0;
              const pct = stats.totalIssues > 0 ? Math.round((numCount / stats.totalIssues) * 100) : 0;
              return (
                <div key={status} className="flex items-center gap-3 text-xs">
                  <span className="w-28 font-mono font-semibold text-[#42526E] dark:text-zinc-400 shrink-0">{status}</span>
                  <div className="flex-1 h-2.5 bg-[#EBECF0] dark:bg-[#222228] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0052CC] dark:bg-[#CCFF00] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-mono font-bold text-[#172B4D] dark:text-zinc-200">{numCount} ({pct}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import type { SystemStats } from '../types';
import { columns } from '../workflow';

const statuses = [{key: 'BACKLOG', label: 'Backlog', color: '#9276c9'} as const, ...columns];

function Bar({ amount, total, color }: { amount: number; total: number; color: string }) {
  const width = total ? (amount / total * 100) + '%' : '0%';
  return <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-[var(--line)]">
    <div className="h-full rounded-full transition-all duration-500" style={{ width, backgroundColor: color }}/>
  </div>;
}

export function AnalyticsView({ stats }: { stats: SystemStats }) {
  const { totalIssues, distributionByStatus, completedStoryPoints, openBugs, velocityPerSprint } = stats;
  const percent = totalIssues ? Math.round(100 * distributionByStatus.DONE / totalIssues) : 0;
  return <div id="vectr-analytics-view" className="p-4 sm:p-8 tabular-nums">
    <h1 className="text-2xl">Project reports</h1>
    <p className="text-sm text-[var(--muted)] mt-1">All issues in this project, including the backlog.</p>
    <dl className="my-6 grid grid-cols-2 md:grid-cols-4 border-y border-[var(--line)] gap-5 py-6">
      {[
        ['Issues done', percent + '%'], ['Total issues', totalIssues],
        ['Points completed', completedStoryPoints], ['Open bugs', openBugs]
      ].map(([label, number]) =>
        <div key={label} className="first:text-[var(--accent)]">
          <dt className="text-sm font-medium">{label}</dt>
          <dd className="font-display text-4xl lg:text-5xl font-bold tracking-tight">{number}</dd>
        </div>)}
    </dl>
    <div className="grid md:grid-cols-2 gap-8 xl:gap-16">
      <section>
        <h2 className="text-xl font-bold mb-5 tracking-tight">Issues by status</h2>
        {statuses.map(({ key, color, label }) =>
          <div key={key} className="flex items-center gap-3 text-sm mb-4">
            <span className="w-20 font-medium">{label}</span>
            <div className="flex-1"><Bar amount={distributionByStatus[key]} total={totalIssues} color={color}/></div>
            <strong className="min-w-6 text-right">{distributionByStatus[key]}</strong>
          </div>)}
      </section>
      <section>
        <h2 className="text-xl font-bold mb-5 tracking-tight">Sprint points completed</h2>
        {!velocityPerSprint.length && <p className="text-sm">Create a sprint in Backlog to track points here.</p>}
        {velocityPerSprint.map(({ sprintName, planned, completed }, index) => (
          <div key={index} className="mb-5">
            <div className="flex justify-between items-baseline gap-3 mb-2 text-sm">
              <span className="font-medium [overflow-wrap:anywhere]">{sprintName}</span>
              <strong className="shrink-0">{completed}/{planned} points</strong>
            </div>
            <Bar amount={completed} total={planned} color="var(--sun)"/>
          </div>
        ))}
      </section>
    </div>
  </div>;
}

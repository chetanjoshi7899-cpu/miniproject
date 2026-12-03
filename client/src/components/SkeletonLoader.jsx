import React from 'react';

export function StatCardsSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 space-y-3"
        >
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-8 w-16 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-2.5 w-32 rounded bg-slate-100 dark:bg-slate-700/60" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 space-y-3 animate-pulse">
      <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-700 mb-4" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-3 last:border-0"
        >
          <div className="space-y-2 flex-1">
            <div className="h-4 w-3/5 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-2/5 rounded bg-slate-100 dark:bg-slate-700/60" />
          </div>
          <div className="h-7 w-20 rounded-lg bg-slate-200 dark:bg-slate-700" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 h-72 flex flex-col justify-between animate-pulse">
      <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="flex items-end gap-3 h-48 pt-4">
        {[40, 75, 55, 90, 65, 80, 45].map((h, i) => (
          <div
            key={i}
            style={{ height: `${h}%` }}
            className="flex-1 rounded-t bg-slate-200 dark:bg-slate-700"
          />
        ))}
      </div>
    </div>
  );
}

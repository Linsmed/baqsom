import { useState, type ReactNode } from 'react';
import { Notice } from './ui';

export const Stat = ({ l, v }: { l: string; v: string }) => (
  <div className="card"><p className="text-sm text-ink-muted">{l}</p><p className="mt-1 font-serif text-2xl font-bold text-brand">{v}</p></div>
);

export const H2 = ({ children }: { children: ReactNode }) => <h2 className="mb-3 mt-8 text-xl font-bold text-brand">{children}</h2>;

type R = { ok: true } | { ok: false; error: string };
export function useNote() {
  const [n, setN] = useState<{ k: 'error' | 'ok'; t: string } | null>(null);
  return {
    node: n ? <div className="my-3"><Notice kind={n.k}>{n.t}</Notice></div> : null,
    show: (r: R, okText: string) => setN(r.ok ? { k: 'ok', t: okText } : { k: 'error', t: r.error }),
    say: (t: string) => setN({ k: 'ok', t }),
  };
}

export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="card overflow-x-auto !p-2">
    <table className="w-full min-w-[560px]">
      <thead><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
      <tbody className="[&>tr]:border-t [&>tr]:border-line">{children}</tbody>
    </table>
  </div>
);

export const COLORS: Record<string, string> = {
  available: 'bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100',
  reserved: 'bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100',
  occupied: 'bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100',
  dirty: 'bg-orange-100 text-orange-900 dark:bg-orange-900 dark:text-orange-100',
  cleaning: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-900 dark:text-yellow-100',
  'awaiting inspection': 'bg-teal-100 text-teal-900 dark:bg-teal-900 dark:text-teal-100',
  'out of order': 'bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100',
  urgent: 'bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100', normal: 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100', low: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-100',
};
export const Pill = ({ s }: { s: string }) => <span className={`chip ${COLORS[s] ?? 'bg-brand-soft text-brand'}`}>{s}</span>;

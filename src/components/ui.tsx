import type { ReactNode } from 'react';
import { fmt, type calcPrice } from '../lib';
import { SETTINGS } from '../settings';

export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className="inline-flex items-center gap-2" aria-label="Baqsom Hotel">
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="8" className="fill-brand" />
      <text x="17" y="25" textAnchor="middle" fontSize="22" fontFamily="Georgia, serif" className="fill-gold">B</text>
    </svg>
    <span className={`font-serif text-xl font-bold leading-none tracking-wide ${light ? 'text-white' : 'text-brand'}`}>
      BAQSOM<span className="block text-[10px] font-normal tracking-[0.35em] text-gold">HOTEL</span>
    </span>
  </span>
);

export const Placeholder = ({ label, hue = 'from-emerald-800 to-emerald-600', className = 'h-48' }: { label: string; hue?: string; className?: string }) => (
  <div className={`flex w-full items-center justify-center rounded-xl bg-gradient-to-br ${hue} p-3 text-center ${className}`} role="img" aria-label={`Placeholder: ${label}`}>
    <span className="rounded bg-black/30 px-3 py-1 text-xs font-medium text-white">Placeholder: {label}</span>
  </div>
);

export const Title = ({ children, sub }: { children: ReactNode; sub?: string }) => (
  <div className="mb-6">
    <h1 className="text-3xl font-bold text-brand sm:text-4xl">{children}</h1>
    {sub && <p className="mt-2 max-w-2xl text-ink-muted">{sub}</p>}
    <div className="mt-3 h-1 w-16 rounded bg-gold" />
  </div>
);

export const Badge = ({ status }: { status: string }) => {
  const c =
    status === 'confirmed' || status === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
    : status === 'cancelled' || status === 'failed' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100'
    : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100';
  return <span className={`chip ${c}`}>{status}</span>;
};

export function Breakdown({ p }: { p: ReturnType<typeof calcPrice> }) {
  const row = (l: string, v: string, bold = false) => (
    <div className={`flex justify-between py-1 ${bold ? 'border-t border-line pt-2 text-lg font-bold text-brand' : 'text-sm'}`}>
      <span>{l}</span><span>{v}</span>
    </div>
  );
  return (
    <div>
      {row(`${p.nights} night${p.nights > 1 ? 's' : ''} × ${fmt(p.rate)}`, fmt(p.room))}
      {p.extras.map((e) => row(e.label, fmt(e.total)))}
      {p.discount > 0 && row(`Promo discount (${p.pct}%)`, '-' + fmt(p.discount))}
      {row(`Service charge (${SETTINGS.serviceChargePct}%)`, fmt(p.service))}
      {row(`VAT (${SETTINGS.vatPct}%)`, fmt(p.vat))}
      {row('Total', fmt(p.total), true)}
    </div>
  );
}

export const Notice = ({ kind, children }: { kind: 'error' | 'ok' | 'info'; children: ReactNode }) => (
  <div
    role={kind === 'error' ? 'alert' : 'status'}
    className={`rounded-xl border p-3 text-sm ${
      kind === 'error' ? 'border-red-300 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200'
      : kind === 'ok' ? 'border-green-300 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200'
      : 'border-gold bg-gold-soft text-ink'
    }`}
  >
    {children}
  </div>
);

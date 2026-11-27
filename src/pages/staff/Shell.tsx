import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useStore } from '../../store';
import { Notice } from '../../components/ui';
import { fmtTime } from '../../lib';
import { TOOLS, toolsFor } from './tools';

export function Shell() {
  const role = useStore((s) => s.role);
  const authed = useStore((s) => s.authed);
  const alerts = useStore((s) => s.alerts);
  const ackAlert = useStore((s) => s.ackAlert);
  const loc = useLocation();
  if (role === 'guest') return <Navigate to="/" replace />;
  if (!authed) return <Navigate to="/login" replace />;
  const seg = loc.pathname.split('/')[2] ?? '';
  const path = seg === 'booking' ? 'bookings' : seg;
  const mine = toolsFor(role);
  const allowed = mine.some((t) => t.path === path);
  if (!allowed && path === '' ) return <Navigate to={'/staff/' + mine[0].path} replace />;
  return (
    <div>
      {(role === 'manager' || role === 'owner') && alerts.filter((a) => !a.ack).map((a) => (
        <div key={a.id} role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-400 bg-red-50 p-3 text-sm font-semibold text-red-800 print:hidden"><span>ALERT {a.kind}: {a.text} ({fmtTime(a.at)})</span><button className="btn-outline !min-h-0 !py-1" onClick={() => ackAlert(a.id)}>Acknowledge</button></div>
      ))}
      <nav className="mb-6 flex flex-wrap gap-2 print:hidden" aria-label="My tools">
        {mine.map((t) => (
          <NavLink key={t.path} to={'/staff/' + t.path} end className={({ isActive }) => `rounded-full border px-3 py-2 text-sm ${isActive ? 'border-brand bg-brand text-white dark:text-cream' : 'border-line bg-surface hover:bg-brand-soft'}`}>{t.label}</NavLink>
        ))}
      </nav>
      {allowed || !TOOLS.some((t) => t.path === path) ? <Outlet /> : <Notice kind="error">Your role ({role}) does not have access to this tool.</Notice>}
    </div>
  );
}

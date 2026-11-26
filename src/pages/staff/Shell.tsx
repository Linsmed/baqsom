import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useStore } from '../../store';
import { Notice } from '../../components/ui';
import { TOOLS, toolsFor } from './tools';

export function Shell() {
  const role = useStore((s) => s.role);
  const loc = useLocation();
  if (role === 'guest') return <Navigate to="/" replace />;
  const seg = loc.pathname.split('/')[2] ?? '';
  const path = seg === 'booking' ? 'bookings' : seg;
  const mine = toolsFor(role);
  const allowed = mine.some((t) => t.path === path);
  if (!allowed && path === '' ) return <Navigate to={'/staff/' + mine[0].path} replace />;
  return (
    <div>
      <nav className="mb-6 flex flex-wrap gap-2 print:hidden" aria-label="My tools">
        {mine.map((t) => (
          <NavLink key={t.path} to={'/staff/' + t.path} end className={({ isActive }) => `rounded-full border px-3 py-2 text-sm ${isActive ? 'border-brand bg-brand text-white dark:text-cream' : 'border-line bg-surface hover:bg-brand-soft'}`}>{t.label}</NavLink>
        ))}
      </nav>
      {allowed || !TOOLS.some((t) => t.path === path) ? <Outlet /> : <Notice kind="error">Your role ({role}) does not have access to this tool.</Notice>}
    </div>
  );
}

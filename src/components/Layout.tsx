import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROLES, useStore, type Role } from '../store';
import { SETTINGS } from '../settings';
import { Logo } from './ui';
import { Concierge } from './Concierge';
import { useTour } from '../tourState';

const Tour = lazy(() => import('./Tour'));

function NetBadge() {
  const o = useStore((s) => s.offline);
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const off = o.sim || o.real;
  if (off) return <span className="chip bg-red-100 text-red-800">Offline{o.queue.length ? ` (${o.queue.length} queued)` : ''}</span>;
  if (Date.now() - o.syncedAt < 8000 && o.syncedN > 0) return <span className="chip bg-green-100 text-green-800">Synced ({o.syncedN})</span>;
  return <span className="chip bg-green-100 text-green-800">Online</span>;
}

const NAV: [string, string][] = [
  ['/', 'Home'], ['/rooms', 'Rooms'], ['/amenities', 'Amenities'], ['/restaurant', 'Restaurant & Bar'], ['/events', 'Event Hall'],
  ['/gallery', 'Gallery'], ['/offers', 'Offers'], ['/faq', 'FAQ'], ['/contact', 'Contact'], ['/directions', 'Map'],
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { role, login, logout, theme, toggleTheme, reset, consent, acceptConsent, offline, setSim, setReal } = useStore();
  const tour = useTour();
  useEffect(() => {
    const f = () => setReal(!navigator.onLine);
    f(); window.addEventListener('online', f); window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, [setReal]);
  const nav = useNavigate();
  const loc = useLocation();

  const onRole = (r: Role) => {
    login(r);
    nav(r === 'guest' ? '/' : '/staff');
  };
  const onReset = () => {
    if (confirm('Reset the demo? All bookings and payments you made will be removed.')) {
      reset();
      nav('/');
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-gold-soft px-4 py-2 text-center text-sm font-medium text-ink print:hidden" role="note">
        Coming soon: Baqsom Hotel is under construction. This is a demo, no real bookings are taken.
      </div>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur print:hidden">
        <div className="container-x flex items-center justify-between gap-3 py-3">
          <Link to="/" aria-label="Baqsom Hotel home"><Logo /></Link>
          <nav className="hidden items-center gap-4 text-sm xl:flex" aria-label="Main">
            {NAV.map(([to, l]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `py-1 hover:text-gold ${isActive ? 'border-b-2 border-gold font-semibold text-brand' : ''}`}>{l}</NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/book" className="btn-primary hidden !px-4 sm:inline-flex">Book now</Link>
            <button className="btn-outline !px-3 xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? '✕' : '☰'}</button>
          </div>
        </div>
        {open && (
          <nav className="container-x grid grid-cols-2 gap-2 pb-4 xl:hidden" aria-label="Mobile">
            {NAV.map(([to, l]) => (
              <NavLink key={to} to={to} end onClick={() => setOpen(false)} className="rounded-lg bg-brand-soft px-3 py-3 text-center font-medium text-brand">{l}</NavLink>
            ))}
            <Link to="/book" onClick={() => setOpen(false)} className="btn-primary col-span-2">Book now</Link>
            <Link to="/manage" onClick={() => setOpen(false)} className="btn-outline col-span-2">Manage my booking</Link>
          </nav>
        )}
        <div className="border-t border-line bg-cream">
          <div className="container-x flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="chip bg-gold text-brand-dark dark:text-cream">Demo mode: sample data</span>
            <NetBadge />
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={offline.sim} onChange={(e) => setSim(e.target.checked)} /> Simulate offline</label>
            <label className="ml-auto flex items-center gap-2">
              <span className="text-ink-muted">Role</span>
              <select className="rounded-lg border border-line bg-surface px-2 py-2" value={role} onChange={(e) => onRole(e.target.value as Role)} aria-label="Switch role">
                {ROLES.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}
              </select>
            </label>
            {role !== 'guest' && <Link to="/staff" className="font-semibold text-brand underline">My dashboard</Link>}
            {role === 'guest' ? <Link to="/login" className="underline">Demo login</Link> : <button className="underline" onClick={() => { logout(); nav('/'); }}>Log out</button>}
            <Link to="/stay" className="font-semibold underline">My stay</Link>
            <Link to="/myroom" className="font-semibold underline">My room</Link>
            <Link to="/manage" className="hidden underline sm:inline">Manage booking</Link>
            <button onClick={toggleTheme} className="rounded-lg border border-line px-3 py-2" aria-label="Toggle dark mode">{theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
            <button onClick={onReset} className="rounded-lg border border-line px-3 py-2">Reset demo</button>
          </div>
        </div>
      </header>

      <main className="container-x flex-1 py-8" key={loc.pathname}><Outlet /></main>

      <footer className="bg-brand-dark text-white print:hidden">
        <div className="container-x grid gap-6 py-8 text-sm sm:grid-cols-3">
          <div><Logo light /><p className="mt-3 opacity-80">{SETTINGS.address}</p></div>
          <div>
            <p className="font-semibold">Contact</p>
            <p className="mt-2 opacity-80">{SETTINGS.contactPhone}<br />{SETTINGS.contactEmail}</p>
          </div>
          <div className="flex flex-col gap-1">
            <Link to="/privacy" className="underline">Privacy (NDPA 2023)</Link>
            <Link to="/group" className="underline">Group &amp; event enquiries</Link>
            <Link to="/manage" className="underline">Find or change a booking</Link>
            <span className="opacity-70">Demo mode: sample data. Not a real hotel yet.</span>
          </div>
        </div>
      </footer>

      <Concierge />
      {tour.step !== null && <Suspense fallback={null}><Tour /></Suspense>}
      {!consent && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface p-4 shadow-lg print:hidden" role="dialog" aria-label="Privacy notice">
          <div className="container-x flex flex-wrap items-center gap-3 text-sm">
            <p className="flex-1 min-w-[240px]">
              We store your demo data only in this browser. We follow the Nigeria Data Protection Act 2023. <Link to="/privacy" className="underline">Read more</Link>.
            </p>
            <button className="btn-primary" onClick={acceptConsent}>I understand</button>
          </div>
        </div>
      )}
    </div>
  );
}


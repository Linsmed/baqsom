import { useNavigate } from 'react-router-dom';
import { ROLES, useStore, type Role } from '../store';
import { Title } from '../components/ui';

const INFO: Record<Role, string> = {
  guest: 'Book, pay, pre-check-in, digital key, room service and the smart room.',
  receptionist: 'Bookings, check-in and check-out, guests, concierge handovers.',
  housekeeping: 'Cleaning tasks, inspections, lost and found, room requests.',
  restaurant: 'Point of sale, kitchen, menu and sales.',
  maintenance: 'Tickets, power, security, CCTV and Wi-Fi vouchers.',
  manager: 'Everything operational: dashboard, pricing, marketing, alerts.',
  owner: 'Revenue, dashboard, facilities, staff and audit.',
};

export function Login() {
  const login = useStore((s) => s.login);
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-4xl">
      <Title sub="Demo only: no passwords. Pick a role and you are in.">Demo login</Title>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((r) => (
          <div key={r} className="card flex flex-col gap-2">
            <h2 className="text-lg font-bold capitalize text-brand">{r}</h2>
            <p className="text-sm text-ink-muted">{INFO[r]}</p>
            <button className="btn-primary mt-auto" onClick={() => { login(r); nav(r === 'guest' ? '/' : '/staff'); }}>Log in as {r}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Link, Navigate } from 'react-router-dom';
import { ROOMS, ROOM_TYPES, typeOf } from '../data';
import { fmt, fmtDate, fmtTime, paidOf, todayISO } from '../lib';
import { bookingTotal, useStore, type Role } from '../store';
import { Badge, Notice, Title } from '../components/ui';

const Stat = ({ l, v }: { l: string; v: string }) => <div className="card"><p className="text-sm text-ink-muted">{l}</p><p className="mt-1 font-serif text-2xl font-bold text-brand">{v}</p></div>;

function BookingsTable({ limit }: { limit?: number }) {
  const { bookings, payments } = useStore();
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead><tr>{['Ref', 'Guest', 'Room', 'Dates', 'Total', 'Paid', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
        <tbody>
          {bookings.slice(0, limit).map((b) => (
            <tr key={b.ref} className="border-t border-line">
              <td className="td font-mono">{b.ref}</td><td className="td">{b.guestName}</td>
              <td className="td">{ROOMS.find((r) => r.id === b.roomId)?.number} · {typeOf(b.typeId).name}</td>
              <td className="td">{fmtDate(b.checkIn)} to {fmtDate(b.checkOut)}</td>
              <td className="td">{fmt(bookingTotal(b).total)}</td><td className="td">{fmt(paidOf(payments, b.ref))}</td>
              <td className="td"><Badge status={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaymentsTable({ limit }: { limit?: number }) {
  const payments = useStore((s) => s.payments);
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[560px]">
        <thead><tr>{['Time', 'Booking', 'Method', 'Type', 'Amount', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
        <tbody>
          {payments.slice(0, limit).map((p) => (
            <tr key={p.id} className="border-t border-line">
              <td className="td">{fmtTime(p.at)}</td><td className="td font-mono">{p.ref}</td><td className="td">{p.method}</td><td className="td">{p.kind}</td>
              <td className="td">{p.status === 'refunded' ? '-' : ''}{fmt(p.amount)}</td><td className="td"><Badge status={p.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function useStats() {
  const { bookings, payments } = useStore();
  const t = todayISO();
  const live = bookings.filter((b) => b.status === 'confirmed');
  const collected = payments.reduce((s, p) => s + (p.status === 'success' ? p.amount : p.status === 'refunded' ? -p.amount : 0), 0);
  const outstanding = live.reduce((s, b) => s + Math.max(0, bookingTotal(b).total - paidOf(payments, b.ref)), 0);
  const inHouse = live.filter((b) => b.checkIn <= t && b.checkOut > t).length;
  return { live, collected, outstanding, inHouse, arrivals: live.filter((b) => b.checkIn === t), departures: live.filter((b) => b.checkOut === t), t };
}

function Reception() {
  const s = useStats();
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat l="Arrivals today" v={String(s.arrivals.length)} /><Stat l="Departures today" v={String(s.departures.length)} />
        <Stat l="Rooms occupied" v={`${s.inHouse} / ${ROOMS.length}`} /><Stat l="Balance to collect" v={fmt(s.outstanding)} />
      </div>
      <h2 className="text-xl font-bold text-brand">Bookings</h2><BookingsTable />
      <h2 className="text-xl font-bold text-brand">Recent payments</h2><PaymentsTable limit={8} />
    </div>
  );
}

function Manager({ owner }: { owner: boolean }) {
  const s = useStats();
  const enquiries = useStore((x) => x.enquiries);
  const sources = Object.entries(s.live.reduce<Record<string, number>>((a, b) => ({ ...a, [b.source]: (a[b.source] || 0) + 1 }), {}));
  const byType = ROOM_TYPES.map((t) => [t.name, s.live.filter((b) => b.typeId === t.id).reduce((x, b) => x + bookingTotal(b).total, 0)] as const);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat l="Collected (net of refunds)" v={fmt(s.collected)} /><Stat l="Outstanding" v={fmt(s.outstanding)} />
        <Stat l="Active bookings" v={String(s.live.length)} /><Stat l="Occupied tonight" v={`${Math.round((s.inHouse / ROOMS.length) * 100)}%`} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card"><h3 className="mb-2 font-bold text-brand">Booking sources</h3>{sources.map(([k, v]) => <p key={k} className="flex justify-between py-1 text-sm"><span>{k}</span><b>{v}</b></p>)}</div>
        <div className="card"><h3 className="mb-2 font-bold text-brand">Booked value by room type</h3>{byType.map(([k, v]) => <p key={k} className="flex justify-between py-1 text-sm"><span>{k}</span><b>{fmt(v)}</b></p>)}</div>
      </div>
      {owner ? <Notice kind="info">Owner view: expenses, power costs and staff performance arrive in the next phase.</Notice> : <>
        <h2 className="text-xl font-bold text-brand">Enquiries ({enquiries.length})</h2>
        <div className="card divide-y divide-line">{enquiries.slice(0, 5).map((e) => <div key={e.id} className="py-2 text-sm"><b>{e.kind}</b> · {e.name} · {e.phone} · {e.guests} guests<br /><span className="text-ink-muted">{e.message || 'No message'}</span></div>)}</div>
      </>}
      <h2 className="text-xl font-bold text-brand">Bookings</h2><BookingsTable limit={owner ? 6 : undefined} />
      <h2 className="text-xl font-bold text-brand">Payments</h2><PaymentsTable limit={owner ? 6 : 12} />
    </div>
  );
}

const COMING: Record<'housekeeping' | 'restaurant' | 'maintenance', { title: string; items: string[] }> = {
  housekeeping: { title: 'Housekeeping', items: ['Room 101: clean after checkout (sample)', 'Room 203: inspect before release (sample)', 'Lost and found: black umbrella (sample)'] },
  restaurant: { title: 'Restaurant and bar', items: ['Table 4: 2 × Jollof rice with chicken (sample)', 'Room 201: breakfast order (sample)', 'Low stock: Chapman syrup (sample)'] },
  maintenance: { title: 'Maintenance', items: ['Room 104: AC not cooling, high priority (sample)', 'Lobby: replace bulb, low priority (sample)', 'Generator service due Friday (sample)'] },
};

export function Staff() {
  const role = useStore((s) => s.role) as Role;
  if (role === 'guest') return <Navigate to="/" replace />;
  const titles: Record<string, string> = { receptionist: 'Front desk', manager: 'Manager dashboard', owner: 'Owner dashboard' };
  const c = role === 'housekeeping' || role === 'restaurant' || role === 'maintenance' ? COMING[role] : null;
  return (
    <div>
      <Title sub={`Signed in as ${role} (demo role, no password).`}>{c ? c.title : titles[role]}</Title>
      {role === 'receptionist' && <Reception />}
      {(role === 'manager' || role === 'owner') && <Manager owner={role === 'owner'} />}
      {c && (
        <div className="space-y-4">
          <Notice kind="info">Your tools are coming in the next phase. For now, here is a preview of sample items.</Notice>
          <ul className="card divide-y divide-line">{c.items.map((i) => <li key={i} className="py-3">{i}</li>)}</ul>
          <Link to="/" className="btn-outline">View public site</Link>
        </div>
      )}
    </div>
  );
}

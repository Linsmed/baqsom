import { useState } from 'react';
import { ROOMS } from '../../data';
import { addDays, fmt, paidOf, todayISO } from '../../lib';
import { stayTotal } from '../../ops';
import { useStore } from '../../store';
import { Title } from '../../components/ui';
import { H2, Stat, Table } from '../../components/bits';

const lagos = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });

export function Insights() {
  const s = useStore();
  const t = todayISO();
  const [range, setRange] = useState<'today' | '7' | '30' | 'custom'>('7');
  const [from, setFrom] = useState(addDays(t, -13));
  const [to, setTo] = useState(t);
  const start = range === 'custom' ? from : addDays(t, range === 'today' ? 0 : -(+range - 1));
  const end = range === 'custom' ? to : t;
  const days: string[] = [];
  for (let d = start; d <= end && days.length < 366; d = addDays(d, 1)) days.push(d);
  const n = Math.max(1, days.length);

  const live = s.bookings.filter((b) => b.status === 'confirmed');
  const perDay = days.map((d) => {
    const real = live.filter((b) => b.checkIn <= d && d < b.checkOut);
    const sample = d < addDays(t, -2); // before the seeded bookings: use sample history
    const k = (Date.parse(d) / 864e5) % 4;
    const sold = sample ? 4 + k : real.length;
    const rev = sample ? sold * 58000 : real.reduce((x, b) => x + (b.rate ?? stayTotal(b).rate), 0);
    const fnb = (sample ? 70000 + k * 6000 : 0) + s.orders.filter((o) => lagos(o.at) === d).reduce((x, o) => x + o.total, 0);
    return { d, sold, rev, fnb };
  });
  const sold = perDay.reduce((x, p) => x + p.sold, 0), rev = perDay.reduce((x, p) => x + p.rev, 0), fnb = perDay.reduce((x, p) => x + p.fnb, 0);
  const power = n * 48000, expenses = power + n * 135000 + n * 42000;
  const outstanding = live.reduce((x, b) => x + Math.max(0, stayTotal(b).total - paidOf(s.payments, b.ref)), 0);
  const sources = Object.entries(live.reduce<Record<string, number>>((a, b) => ({ ...a, [b.source]: (a[b.source] ?? 0) + 1 }), {}));
  const maxSrc = Math.max(1, ...sources.map(([, c]) => c));
  const maxRev = Math.max(1, ...perDay.map((p) => p.rev));
  const alerts = [
    ...s.alerts.filter((a) => !a.ack).map((a) => `${a.kind}: ${a.text}`),
    ...s.stock.filter((k) => k.qty < k.min).map((k) => `Low stock: ${k.name} (${k.qty} ${k.unit}, minimum ${k.min})`),
    ...s.feedback.filter((f) => f.status === 'open').map((f) => `Open complaint from room ${f.room}: ${f.comment}`),
    ...s.tickets.filter((x) => x.priority === 'urgent' && x.status !== 'resolved').map((x) => `Urgent ticket: ${x.title} (${x.area})`),
    'Diesel tank below 35%: plan a delivery',
  ];
  const kpi: [string, string][] = [
    ['Occupancy', `${Math.round((sold / (ROOMS.length * n)) * 100)}%`], ['Revenue (rooms)', fmt(rev)], ['ADR', fmt(sold ? rev / sold : 0)], ['RevPAR', fmt(rev / (ROOMS.length * n))],
    ['Restaurant sales', fmt(fnb)], ['Outstanding payments', fmt(outstanding)], ['Power costs', fmt(power)], ['Expenses (total)', fmt(expenses)],
  ];
  const staffRows = s.staff.map((p, i) => [p.name, p.title, s.tasks.filter((x) => x.staffId === p.id && (x.status === 'done' || x.status === 'passed')).length + n * (2 + (i % 3)), (3.8 + (i % 5) / 10).toFixed(1)] as const);

  const csv = () => {
    const rows = [['Baqsom Hotel report', `${start} to ${end}`], ...kpi, [], ['Date', 'Rooms sold', 'Room revenue', 'Restaurant'], ...perDay.map((p) => [p.d, p.sold, p.rev, p.fnb]), [], ['Source', 'Bookings'], ...sources];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `baqsom-report-${start}-to-${end}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <Title sub={`${start} to ${end}. Computed from the demo store, with sample history for earlier days.`}>Management dashboard</Title>
      <div className="card flex flex-wrap items-end gap-2 print:hidden">
        {([['today', 'Today'], ['7', '7 days'], ['30', '30 days'], ['custom', 'Custom']] as const).map(([k, l]) => <button key={k} className={range === k ? 'btn-primary' : 'btn-outline'} onClick={() => setRange(k)}>{l}</button>)}
        {range === 'custom' && <><input type="date" className="input !w-auto" value={from} max={to} onChange={(e) => setFrom(e.target.value)} aria-label="From" /><input type="date" className="input !w-auto" value={to} min={from} onChange={(e) => setTo(e.target.value)} aria-label="To" /></>}
        <span className="ml-auto flex gap-2"><button className="btn-gold" onClick={csv}>Export CSV</button><button className="btn-gold" onClick={() => window.print()}>Export PDF</button></span>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">{kpi.map(([l, v]) => <Stat key={l} l={l} v={v} />)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card"><h3 className="mb-2 font-bold text-brand">Room revenue per day</h3>
          <div className="flex h-36 items-end gap-1">{perDay.slice(-31).map((p) => <div key={p.d} title={`${p.d}: ${fmt(p.rev)}`} className="flex-1 rounded-t bg-brand" style={{ height: `${(p.rev / maxRev) * 100}%` }} />)}</div></div>
        <div className="card space-y-2"><h3 className="font-bold text-brand">Booking sources</h3>
          {sources.map(([k, c]) => <div key={k} className="text-sm"><div className="flex justify-between"><span>{k}</span><b>{c}</b></div><div className="h-3 rounded bg-brand-soft"><div className="h-3 rounded bg-gold" style={{ width: `${(c / maxSrc) * 100}%` }} /></div></div>)}</div>
      </div>
      <H2>Alerts</H2>
      <div className="card"><ul className="list-disc space-y-1 pl-5 text-sm">{alerts.map((a, i) => <li key={i}>{a}</li>)}</ul></div>
      <H2>Staff performance</H2>
      <Table head={['Staff', 'Role', 'Tasks completed', 'Rating (out of 5)']}>{staffRows.map((r) => <tr key={r[0]}><td className="td">{r[0]}</td><td className="td">{r[1]}</td><td className="td">{r[2]}</td><td className="td">{r[3]}</td></tr>)}</Table>
    </div>
  );
}

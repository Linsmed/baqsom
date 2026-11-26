import { useState } from 'react';
import { fmtDate, fmtTime, todayISO } from '../../lib';
import { DAYS } from '../../ops';
import { useStore } from '../../store';
import { Notice, Title } from '../../components/ui';
import { H2, Table, useNote } from '../../components/bits';
import { TOOLS } from './tools';
import { ROLES } from '../../store';

export function Messages() {
  const { messages, sendReminders } = useStore();
  const note = useNote();
  return (
    <div>
      <Title sub="Simulated SMS, email and WhatsApp. Nothing is really sent.">Message log</Title>
      <button className="btn-outline" onClick={() => note.say(`${sendReminders()} pre-arrival reminder(s) queued for tomorrow's arrivals.`)}>Send pre-arrival reminders (tomorrow)</button>
      {note.node}
      <div className="mt-4"><Table head={['Time', 'Channel', 'To', 'Type', 'Message']}>
        {messages.map((m) => <tr key={m.id}><td className="td whitespace-nowrap">{fmtTime(m.at)}</td><td className="td">{m.channel}</td><td className="td">{m.to}</td><td className="td">{m.kind}</td><td className="td">{m.body}</td></tr>)}
      </Table></div>
    </div>
  );
}

export function AuditLog() {
  const audit = useStore((s) => s.audit);
  return (
    <div><Title sub="Key actions with who and when (West Africa Time).">Audit log</Title>
      <Table head={['When', 'Who', 'Action', 'Detail']}>{audit.map((a) => <tr key={a.id}><td className="td whitespace-nowrap">{fmtTime(a.at)}</td><td className="td">{a.who}</td><td className="td">{a.action}</td><td className="td">{a.detail}</td></tr>)}</Table>
    </div>
  );
}

export function Feedback() {
  const { feedback, resolveFeedback } = useStore();
  const avg = feedback.filter((f) => f.kind === 'rating' || f.rating).reduce((x, f, _, a) => x + f.rating / a.length, 0);
  return (
    <div><Title sub={`Average rating ${avg.toFixed(1)} / 5 from ${feedback.length} responses.`}>Complaints and ratings</Title>
      <div className="space-y-3">
        {feedback.map((f) => (
          <div key={f.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-semibold">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)} · Room {f.room} · {f.guest} <span className="chip bg-brand-soft text-brand">{f.kind}</span></p><p className="text-sm">{f.comment}</p><p className="text-xs text-ink-muted">{fmtTime(f.at)}</p></div>
            {f.status === 'open' ? <button className="btn-gold" onClick={() => resolveFeedback(f.id)}>Mark resolved</button> : <span className="chip bg-green-100 text-green-800">resolved</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Inventory() {
  const { stock, suppliers, pos, createPO, receivePO } = useStore();
  const [sp, setSp] = useState('sp1');
  const [qty, setQty] = useState<Record<string, number>>({});
  const low = stock.filter((k) => k.qty <= k.min);
  const mine = stock.filter((k) => k.supplierId === sp);
  const name = (id: string) => stock.find((k) => k.id === id)?.name;
  return (
    <div>
      <Title sub="Low-stock items are flagged. Create a purchase order, then receive goods to update stock.">Inventory and suppliers</Title>
      {low.length > 0 && <Notice kind="error">Low stock: {low.map((k) => `${k.name} (${k.qty} ${k.unit})`).join(', ')}</Notice>}
      <H2>Stock</H2>
      <Table head={['Item', 'In stock', 'Minimum', 'Supplier', 'Status']}>
        {stock.map((k) => <tr key={k.id}><td className="td">{k.name}</td><td className="td">{k.qty} {k.unit}</td><td className="td">{k.min}</td><td className="td">{suppliers.find((s) => s.id === k.supplierId)?.name}</td><td className="td">{k.qty <= k.min ? <span className="chip bg-red-100 text-red-800">low</span> : <span className="chip bg-green-100 text-green-800">ok</span>}</td></tr>)}
      </Table>
      <H2>Suppliers</H2>
      <Table head={['Supplier', 'Contact', 'Phone']}>{suppliers.map((s) => <tr key={s.id}><td className="td">{s.name}</td><td className="td">{s.contact}</td><td className="td">{s.phone}</td></tr>)}</Table>
      <H2>New purchase order</H2>
      <div className="card space-y-3">
        <select className="input max-w-xs" value={sp} onChange={(e) => { setSp(e.target.value); setQty({}); }} aria-label="Supplier">{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        {mine.map((k) => <label key={k.id} className="flex items-center justify-between gap-3 text-sm"><span>{k.name} ({k.unit})</span><input className="input !min-h-0 !w-24 !py-1" type="number" min={0} value={qty[k.id] ?? ''} onChange={(e) => setQty({ ...qty, [k.id]: +e.target.value })} aria-label={`Quantity of ${k.name}`} /></label>)}
        <button className="btn-primary" disabled={!Object.values(qty).some((q) => q > 0)} onClick={() => { createPO(sp, Object.entries(qty).filter(([, q]) => q > 0).map(([stockId, q]) => ({ stockId, qty: q }))); setQty({}); }}>Create purchase order</button>
      </div>
      <H2>Purchase orders</H2>
      <Table head={['PO', 'Supplier', 'Items', 'Status', '']}>
        {pos.map((p) => <tr key={p.id}><td className="td font-mono">{p.id}</td><td className="td">{suppliers.find((s) => s.id === p.supplierId)?.name}</td><td className="td">{p.lines.map((l) => `${l.qty} × ${name(l.stockId)}`).join(', ')}</td><td className="td">{p.status}</td>
          <td className="td">{p.status === 'ordered' && <button className="btn-gold !min-h-0 !py-1" onClick={() => receivePO(p.id)}>Receive goods</button>}</td></tr>)}
      </Table>
    </div>
  );
}

export function StaffPage() {
  const { staff, roster, cycleShift, attendance, sign, role } = useStore();
  const d = todayISO();
  const mgr = role === 'manager';
  return (
    <div>
      <Title sub="Staff list, weekly roster, attendance and role permissions.">Staff and shifts</Title>
      <Table head={['Name', 'Title', 'Role', 'Phone', 'Today', '']}>
        {staff.map((s) => {
          const a = attendance.find((x) => x.staffId === s.id && x.date === d && !x.out) ?? attendance.find((x) => x.staffId === s.id && x.date === d);
          return (
            <tr key={s.id}><td className="td">{s.name}</td><td className="td">{s.title}</td><td className="td">{s.role}</td><td className="td">{s.phone}</td>
              <td className="td">{a ? (a.out ? `Signed out ${fmtTime(a.out)}` : `In since ${fmtTime(a.in)}`) : 'Not signed in'}</td>
              <td className="td">{mgr && (a && !a.out ? <button className="btn-outline !min-h-0 !py-1" onClick={() => sign(s.id, true)}>Sign out</button> : <button className="btn-outline !min-h-0 !py-1" onClick={() => sign(s.id, false)}>Sign in</button>)}</td></tr>
          );
        })}
      </Table>
      <H2>Shift roster {mgr && <span className="text-sm font-normal text-ink-muted">(click a cell to change the shift)</span>}</H2>
      <Table head={['Staff', ...DAYS]}>
        {staff.map((s) => <tr key={s.id}><td className="td">{s.name}</td>{DAYS.map((_, i) => <td key={i} className="td">{mgr ? <button className="underline" onClick={() => cycleShift(s.id, i)}>{roster[s.id][i]}</button> : roster[s.id][i]}</td>)}</tr>)}
      </Table>
      <H2>Permissions by role</H2>
      <Table head={['Tool', ...ROLES.filter((r) => r !== 'guest').map((r) => r)]}>
        {TOOLS.map((t) => <tr key={t.path}><td className="td">{t.label}</td>{ROLES.filter((r) => r !== 'guest').map((r) => <td key={r} className="td">{(t.roles as string[]).includes(r) ? '✓' : ''}</td>)}</tr>)}
      </Table>
      <p className="mt-2 text-xs text-ink-muted">Shifts: Morning 7am to 3pm, Afternoon 3pm to 11pm, Night 11pm to 7am (WAT). {fmtDate(d)}</p>
    </div>
  );
}


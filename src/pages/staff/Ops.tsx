import { useState } from 'react';
import { ROOMS } from '../../data';
import { fmt, fmtTime, todayISO } from '../../lib';
import { floorOf, roomNo, type HkTask, type OrderStatus } from '../../ops';
import { useStore } from '../../store';
import { Title } from '../../components/ui';
import { H2, Pill, Stat, Table, useNote } from '../../components/bits';

const COLS: [HkTask['status'], string][] = [['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done, awaiting inspection']];

export function Tasks() {
  const { tasks, staff, startTask, finishTask, inspect, role, roomState } = useStore();
  const [by, setBy] = useState<'status' | 'floor' | 'staff'>('status');
  const [fail, setFail] = useState('');
  const maids = staff.filter((s) => s.role === 'housekeeping');
  const open = tasks.filter((t) => t.status !== 'passed');
  const groups: [string, HkTask[]][] = by === 'status' ? COLS.map(([k, l]) => [l, open.filter((t) => t.status === k)])
    : by === 'floor' ? [1, 2, 3, 4].map((f) => [`Floor ${f}`, open.filter((t) => floorOf(t.roomId) === f)])
    : [...maids.map((m) => [m.name, open.filter((t) => t.staffId === m.id)] as [string, HkTask[]]), ['Unassigned', open.filter((t) => !t.staffId)]];
  return (
    <div>
      <Title sub="Checkout creates a cleaning task automatically. A room is sold again only after the supervisor passes inspection.">Housekeeping tasks</Title>
      <div className="mb-4 flex gap-2">{(['status', 'floor', 'staff'] as const).map((k) => <button key={k} className={by === k ? 'btn-primary !min-h-0 !py-2' : 'btn-outline !min-h-0 !py-2'} onClick={() => setBy(k)}>By {k}</button>)}</div>
      <div className="grid gap-4 md:grid-cols-3">
        {groups.map(([label, list]) => (
          <div key={label} className="space-y-3"><h3 className="font-bold text-brand">{label} ({list.length})</h3>
            {list.map((t) => (
              <div key={t.id} className="card space-y-2 !p-3">
                <p className="font-semibold">Room {roomNo(t.roomId)} · {t.title}</p>
                <p className="text-xs text-ink-muted">{fmtTime(t.at)} · {t.kind === 'clean' ? 'room state: ' + (roomState[t.roomId] ?? 'ready') : 'guest request'}{t.note ? ' · ' + t.note : ''}</p>
                {t.status === 'todo' && <div className="flex gap-2"><select className="input !min-h-0 !py-1" aria-label="Assign" value={t.staffId ?? ''} onChange={(e) => startTask(t.id, e.target.value)}><option value="">Start with…</option>{maids.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>}
                {t.status === 'doing' && <button className="btn-primary !min-h-0 !py-2" onClick={() => finishTask(t.id)}>{t.kind === 'clean' ? 'Mark cleaned' : 'Mark done'}</button>}
                {t.status === 'done' && (role === 'manager' || role === 'housekeeping') && (
                  <div className="space-y-2"><input className="input !min-h-0 !py-1" placeholder="Inspection note (if failing)" value={fail} onChange={(e) => setFail(e.target.value)} aria-label="Inspection note" />
                    <div className="flex gap-2"><button className="btn-gold !min-h-0 !py-2" onClick={() => { inspect(t.id, true, ''); setFail(''); }}>Pass inspection</button><button className="btn-danger !min-h-0 !py-2" onClick={() => { inspect(t.id, false, fail); setFail(''); }}>Fail</button></div></div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LostFound() {
  const { lostFound, addLost, returnLost } = useStore();
  const [f, setF] = useState({ item: '', place: '' });
  const [to, setTo] = useState<Record<string, string>>({});
  return (
    <div>
      <Title sub="Register items found in rooms and public areas, and record when they are returned.">Lost and found</Title>
      <form className="card grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (f.item) { addLost(f.item, f.place || 'Unknown'); setF({ item: '', place: '' }); } }}>
        <input className="input" placeholder="Item" value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} aria-label="Item" />
        <input className="input" placeholder="Where found" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} aria-label="Where found" />
        <button className="btn-primary">Add to register</button>
      </form>
      <H2>Register</H2>
      <Table head={['Item', 'Found at', 'When', 'Status']}>
        {lostFound.map((l) => <tr key={l.id}><td className="td">{l.item}</td><td className="td">{l.place}</td><td className="td">{fmtTime(l.at)}</td>
          <td className="td">{l.status === 'returned' ? `Returned to ${l.returnedTo}` : <span className="flex gap-2"><input className="input !min-h-0 !py-1" placeholder="Returned to" value={to[l.id] ?? ''} onChange={(e) => setTo({ ...to, [l.id]: e.target.value })} aria-label="Returned to" /><button className="btn-outline !min-h-0 !py-1" onClick={() => returnLost(l.id, to[l.id] || 'Owner')}>Return</button></span>}</td></tr>)}
      </Table>
    </div>
  );
}

export function Pos() {
  const { menu, bookings, placeOrder } = useStore();
  const [kind, setKind] = useState<'table' | 'takeaway' | 'room'>('table');
  const [table, setTable] = useState('1');
  const [ref, setRef] = useState('');
  const [pay, setPay] = useState<'cash' | 'transfer'>('cash');
  const [cart, setCart] = useState<Record<string, number>>({});
  const note = useNote();
  const lines = menu.filter((m) => cart[m.id]).map((m) => ({ name: m.name, price: m.price, qty: cart[m.id] }));
  const total = lines.reduce((x, l) => x + l.price * l.qty, 0);
  const inh = bookings.filter((b) => b.stage === 'in');
  const send = () => {
    const room = inh.find((b) => b.ref === ref);
    const r = placeOrder({ kind, where: kind === 'table' ? `Table ${table}` : kind === 'takeaway' ? 'Takeaway' : `Room ${roomNo(room?.roomId)}`, ref: kind === 'room' ? ref : undefined, lines, pay: kind === 'room' ? 'room' : pay });
    note.show(r, 'Order sent to the kitchen.');
    if (r.ok) setCart({});
  };
  return (
    <div>
      <Title sub="Tap items to add them. Room orders are charged to the guest folio.">Point of sale</Title>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-2 sm:grid-cols-2 lg:col-span-2">
          {menu.map((m) => (
            <button key={m.id} disabled={m.soldOut} onClick={() => setCart({ ...cart, [m.id]: (cart[m.id] ?? 0) + 1 })} className="card flex justify-between text-left disabled:opacity-50 !p-3">
              <span>{m.name}{m.soldOut && <b className="ml-2 text-red-700">sold out</b>}</span><b>{fmt(m.price)}</b>
            </button>
          ))}
        </div>
        <div className="card space-y-3">
          <div className="flex gap-2">{(['table', 'takeaway', 'room'] as const).map((k) => <button key={k} className={kind === k ? 'btn-primary !min-h-0 !px-3 !py-2' : 'btn-outline !min-h-0 !px-3 !py-2'} onClick={() => setKind(k)}>{k}</button>)}</div>
          {kind === 'table' && <input className="input" type="number" min={1} value={table} onChange={(e) => setTable(e.target.value)} aria-label="Table number" />}
          {kind === 'room' ? <select className="input" value={ref} onChange={(e) => setRef(e.target.value)} aria-label="In-house room"><option value="">Choose in-house room</option>{inh.map((b) => <option key={b.ref} value={b.ref}>Room {roomNo(b.roomId)} {b.guestName}</option>)}</select>
            : <select className="input" value={pay} onChange={(e) => setPay(e.target.value as 'cash' | 'transfer')} aria-label="Payment"><option value="cash">Cash</option><option value="transfer">Bank transfer</option></select>}
          {lines.map((l) => <p key={l.name} className="flex justify-between text-sm"><span>{l.qty} × {l.name}</span><span>{fmt(l.qty * l.price)} <button className="ml-1 text-red-700" onClick={() => setCart({ ...cart, [menu.find((m) => m.name === l.name)!.id]: l.qty - 1 })} aria-label="Remove one">−</button></span></p>)}
          <p className="flex justify-between border-t border-line pt-2 text-lg font-bold text-brand"><span>Total</span><span>{fmt(total)}</span></p>
          <button className="btn-primary w-full" disabled={!lines.length || (kind === 'room' && !ref)} onClick={send}>Send to kitchen</button>
          {note.node}
        </div>
      </div>
    </div>
  );
}

const NEXT: Record<OrderStatus, [OrderStatus, string] | null> = { received: ['preparing', 'Start preparing'], preparing: ['ready', 'Mark ready'], ready: ['served', 'Mark served'], served: null };
export function Kitchen() {
  const { orders, setOrderStatus } = useStore();
  const cols: OrderStatus[] = ['received', 'preparing', 'ready', 'served'];
  return (
    <div>
      <Title sub="Orders from the restaurant, takeaway and room service appear here instantly.">Kitchen orders</Title>
      <div className="grid gap-4 md:grid-cols-4">
        {cols.map((c) => (
          <div key={c} className="space-y-3"><h3 className="font-bold capitalize text-brand">{c} ({orders.filter((o) => o.status === c).length})</h3>
            {orders.filter((o) => o.status === c).slice(0, c === 'served' ? 5 : 30).map((o) => (
              <div key={o.id} className="card space-y-1 !p-3"><p className="font-semibold">{o.where} <span className="text-xs text-ink-muted">{o.id}</span></p>
                {o.lines.map((l) => <p key={l.name} className="text-sm">{l.qty} × {l.name}</p>)}
                <p className="text-xs text-ink-muted">{fmtTime(o.at)} · {o.pay === 'room' ? 'charged to room' : 'paid ' + o.pay}</p>
                {NEXT[c] && <button className="btn-primary !min-h-0 !py-2" onClick={() => setOrderStatus(o.id, NEXT[c]![0])}>{NEXT[c]![1]}</button>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MenuAdmin() {
  const { menu, toggleSoldOut, setMenuPrice } = useStore();
  return (
    <div>
      <Title sub="Prices in ₦ (service charge and VAT included). Sold-out items disappear from guest ordering.">Menu</Title>
      <Table head={['Item', 'Category', 'Price', 'Availability']}>
        {menu.map((m) => <tr key={m.id}><td className="td">{m.name}</td><td className="td">{m.cat}</td>
          <td className="td"><input className="input !min-h-0 !w-28 !py-1" type="number" min={0} value={m.price} onChange={(e) => setMenuPrice(m.id, +e.target.value)} aria-label={`Price of ${m.name}`} /></td>
          <td className="td"><button className={m.soldOut ? 'btn-danger !min-h-0 !py-1' : 'btn-outline !min-h-0 !py-1'} onClick={() => toggleSoldOut(m.id)}>{m.soldOut ? 'Sold out (tap to restore)' : 'Available (tap for sold out)'}</button></td></tr>)}
      </Table>
    </div>
  );
}

export function Sales() {
  const { orders } = useStore();
  const today = orders.filter((o) => new Date(o.at).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }) === todayISO());
  const sum = (f: (o: (typeof orders)[0]) => boolean) => today.filter(f).reduce((x, o) => x + o.total, 0);
  const items = Object.entries(today.flatMap((o) => o.lines).reduce<Record<string, number>>((a, l) => ({ ...a, [l.name]: (a[l.name] ?? 0) + l.qty }), {})).sort((a, b) => b[1] - a[1]);
  return (
    <div>
      <Title sub="Today, from the shared order list.">Restaurant sales summary</Title>
      <div className="grid gap-4 sm:grid-cols-4"><Stat l="Orders" v={String(today.length)} /><Stat l="Total sales" v={fmt(sum(() => true))} /><Stat l="Charged to rooms" v={fmt(sum((o) => o.pay === 'room'))} /><Stat l="Cash and transfer" v={fmt(sum((o) => o.pay !== 'room'))} /></div>
      <H2>Best sellers</H2>
      <div className="card divide-y divide-line">{items.map(([n, q]) => <p key={n} className="flex justify-between py-2 text-sm"><span>{n}</span><b>{q}</b></p>)}</div>
    </div>
  );
}

export function Tickets() {
  const { tickets, staff, addTicket, setTicket, roomState } = useStore();
  const [f, setF] = useState({ roomId: '', area: '', title: '', priority: 'normal' as 'low' | 'normal' | 'urgent', ooo: true });
  const [hist, setHist] = useState('');
  const note = useNote();
  const techs = staff.filter((s) => s.role === 'maintenance');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title) return;
    note.show(addTicket({ ...f, roomId: f.roomId || undefined, area: f.roomId ? 'Room ' + roomNo(f.roomId) : f.area || 'Public area' }), f.priority === 'urgent' && f.roomId && f.ooo ? 'Urgent ticket created. The room is now out of order and cannot be booked.' : 'Ticket created.');
    setF({ ...f, title: '', area: '' });
  };
  const order = { urgent: 0, normal: 1, low: 2 };
  const active = tickets.filter((t) => t.status !== 'resolved').sort((a, b) => order[a.priority] - order[b.priority]);
  return (
    <div>
      <Title sub="An urgent ticket on a room can take it out of order so it cannot be booked. Resolving it sends the room to housekeeping.">Maintenance tickets</Title>
      <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-4">
        <select className="input" value={f.roomId} onChange={(e) => setF({ ...f, roomId: e.target.value })} aria-label="Room"><option value="">Not a room</option>{ROOMS.map((r) => <option key={r.id} value={r.id}>Room {r.number}</option>)}</select>
        <input className="input" placeholder="Area (if not a room)" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} aria-label="Area" />
        <select className="input" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as 'low' })} aria-label="Priority"><option>low</option><option>normal</option><option>urgent</option></select>
        <input className="input" placeholder="What is wrong?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Issue" />
        <label className="flex items-center gap-2 sm:col-span-3"><input type="checkbox" checked={f.ooo} onChange={(e) => setF({ ...f, ooo: e.target.checked })} /> If urgent and a room, mark the room out of order</label>
        <button className="btn-primary">Create ticket</button>
      </form>
      {note.node}
      <H2>Open tickets ({active.length})</H2>
      <Table head={['Priority', 'Where', 'Issue', 'Technician', 'Status', '']}>
        {active.map((t) => (
          <tr key={t.id}><td className="td"><Pill s={t.priority} /></td><td className="td">{t.area}{t.ooo && roomState[t.roomId ?? ''] === 'ooo' ? ' (out of order)' : ''}</td><td className="td">{t.title}</td>
            <td className="td"><select className="input !min-h-0 !py-1" value={t.tech ?? ''} aria-label="Technician" onChange={(e) => setTicket(t.id, { tech: e.target.value, status: t.status === 'open' ? 'assigned' : t.status })}><option value="">Unassigned</option>{techs.map((x) => <option key={x.id}>{x.name}</option>)}</select></td>
            <td className="td">{t.status}</td>
            <td className="td"><div className="flex gap-1">{t.status !== 'in progress' && <button className="btn-outline !min-h-0 !px-2 !py-1" onClick={() => setTicket(t.id, { status: 'in progress' })}>Start</button>}<button className="btn-gold !min-h-0 !px-2 !py-1" onClick={() => setTicket(t.id, { status: 'resolved' })}>Resolve</button></div></td></tr>
        ))}
      </Table>
      <H2>Repair history</H2>
      <select className="input mb-3 max-w-xs" value={hist} onChange={(e) => setHist(e.target.value)} aria-label="Filter by room"><option value="">All rooms</option>{ROOMS.map((r) => <option key={r.id} value={r.id}>Room {r.number}</option>)}</select>
      <Table head={['Where', 'Issue', 'Technician', 'Fixed']}>
        {tickets.filter((t) => t.status === 'resolved' && (!hist || t.roomId === hist)).map((t) => <tr key={t.id}><td className="td">{t.area}</td><td className="td">{t.title}</td><td className="td">{t.tech ?? '-'}</td><td className="td">{t.resolvedAt ? fmtTime(t.resolvedAt) : ''}</td></tr>)}
      </Table>
    </div>
  );
}

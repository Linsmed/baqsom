import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ROOMS, ROOM_TYPES, typeOf } from '../../data';
import { addDays, fmt, fmtDate, fmtTime, freeRooms, isRoomFree, nightsBetween, todayISO } from '../../lib';
import { folioOf, maxExtend, roomLabel, roomNo, sellable, stayTotal, type RoomLabel } from '../../ops';
import { useStore } from '../../store';
import { Badge, Notice, Title } from '../../components/ui';
import { H2, Pill, Stat, Table, useNote } from '../../components/bits';

export function Calendar() {
  const { bookings, roomState } = useStore();
  const [off, setOff] = useState(0);
  const start = addDays(todayISO(), off);
  const days = Array.from({ length: 14 }, (_, i) => addDays(start, i));
  return (
    <div>
      <Title sub="Next 14 days by room. Click a stay to open it.">Booking calendar</Title>
      <div className="mb-3 flex gap-2"><button className="btn-outline !min-h-0 !py-2" onClick={() => setOff(off - 7)}>Previous week</button><button className="btn-outline !min-h-0 !py-2" onClick={() => setOff(0)}>Today</button><button className="btn-outline !min-h-0 !py-2" onClick={() => setOff(off + 7)}>Next week</button></div>
      <div className="card overflow-x-auto !p-2">
        <table className="w-full min-w-[900px] text-xs">
          <thead><tr><th className="th">Room</th>{days.map((d) => <th key={d} className={`th ${d === todayISO() ? 'text-gold' : ''}`}>{new Date(d + 'T12:00:00Z').toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', timeZone: 'UTC' })}</th>)}</tr></thead>
          <tbody>
            {ROOMS.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="td whitespace-nowrap font-semibold">{r.number} <span className="font-normal text-ink-muted">{typeOf(r.typeId).name.split(' ')[0]}</span></td>
                {days.map((d) => {
                  const b = bookings.find((x) => x.status === 'confirmed' && x.roomId === r.id && x.checkIn <= d && d < x.checkOut);
                  const ooo = roomState[r.id] === 'ooo';
                  return (
                    <td key={d} className="p-0.5">
                      {b ? <Link to={`/staff/booking/${b.ref}`} className={`block truncate rounded px-1 py-1 ${b.stage === 'in' ? 'bg-purple-200 text-purple-950' : b.stage === 'out' ? 'bg-gray-200 text-gray-800' : 'bg-blue-200 text-blue-950'}`}>{b.guestName.split(' ')[0]}</Link>
                        : ooo ? <span className="block rounded bg-red-100 px-1 py-1 text-red-900">OOO</span> : <span className="block px-1 py-1 text-ink-muted">·</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-muted">Blue: reserved. Purple: in-house. Grey: checked out. Red: out of order.</p>
    </div>
  );
}

export function RoomBoard() {
  const { bookings, roomState, tasks, tickets } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const labels: RoomLabel[] = ['available', 'reserved', 'occupied', 'dirty', 'cleaning', 'awaiting inspection', 'out of order'];
  const r = ROOMS.find((x) => x.id === sel);
  return (
    <div>
      <Title sub="Live status from housekeeping, maintenance and front desk. Click a room for details.">Room status board</Title>
      <div className="mb-4 flex flex-wrap gap-2">{labels.map((l) => <Pill key={l} s={l} />)}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {ROOMS.map((x) => {
          const l = roomLabel(x.id, bookings, roomState[x.id]);
          return (
            <button key={x.id} onClick={() => setSel(x.id)} className={`rounded-xl border p-3 text-left ${sel === x.id ? 'border-gold ring-2 ring-gold' : 'border-line'} bg-surface`}>
              <p className="font-serif text-xl font-bold text-brand">{x.number}</p><p className="mb-2 text-xs text-ink-muted">{typeOf(x.typeId).name}</p><Pill s={l} />
            </button>
          );
        })}
      </div>
      {r && (
        <div className="card mt-6 space-y-2">
          <h3 className="text-lg font-bold text-brand">Room {r.number}, floor {r.floor}, {typeOf(r.typeId).name} ({fmt(typeOf(r.typeId).price)})</h3>
          <p>Status: <Pill s={roomLabel(r.id, bookings, roomState[r.id])} /> {sellable(roomState[r.id], todayISO()) ? <span className="text-sm text-green-700">Sellable today</span> : <span className="text-sm text-red-700">Not sellable today</span>}</p>
          <p className="text-sm font-semibold">Stays</p>
          {bookings.filter((b) => b.roomId === r.id && b.status === 'confirmed').slice(0, 5).map((b) => <p key={b.ref} className="text-sm"><Link className="underline" to={`/staff/booking/${b.ref}`}>{b.ref}</Link> {b.guestName}, {fmtDate(b.checkIn)} to {fmtDate(b.checkOut)} {b.stage === 'in' ? '(in-house)' : b.stage === 'out' ? '(checked out)' : ''}</p>)}
          <p className="text-sm font-semibold">Housekeeping</p>
          {tasks.filter((t) => t.roomId === r.id).slice(0, 4).map((t) => <p key={t.id} className="text-sm">{t.title}: {t.status}</p>)}
          <p className="text-sm font-semibold">Repair history</p>
          {tickets.filter((t) => t.roomId === r.id).map((t) => <p key={t.id} className="text-sm">{t.title} ({t.priority}): {t.status}{t.resolvedAt ? ', fixed ' + fmtTime(t.resolvedAt) : ''}</p>)}
          {!tickets.some((t) => t.roomId === r.id) && <p className="text-sm text-ink-muted">No repairs recorded.</p>}
        </div>
      )}
    </div>
  );
}

export function Bookings() {
  const { bookings, payments, charges, corporates, roomState, createBooking, checkIn, recordPayment } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState({ typeId: 'std', nights: 1, name: '', phone: '', email: '', corp: '', now: true, pay: 'none' });
  const note = useNote();
  const nav = useNavigate();
  const t = todayISO();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const corp = corporates.find((c) => c.id === f.corp);
    const rate = corp ? Math.round(typeOf(f.typeId).price * (1 - corp.discountPct / 100)) : undefined;
    const r = createBooking({ typeId: f.typeId, checkIn: t, checkOut: addDays(t, f.nights), adults: 1, children: 0, addOns: [], guestName: f.name, phone: f.phone, email: f.email || 'walkin@example.ng', source: 'Walk-in', rate, corpId: corp?.id });
    if (!r.ok) return note.show(r, '');
    if (f.pay !== 'none') recordPayment({ ref: r.booking.ref, method: f.pay, kind: 'full', amount: stayTotal(r.booking).total, status: 'success' });
    if (f.now) { const c = checkIn(r.booking.ref); if (!c.ok) return note.show(c, ''); }
    nav(`/staff/booking/${r.booking.ref}`);
  };
  const freeNow = (id: string) => freeRooms(ROOMS.filter((x) => sellable(roomState[x.id], t)), bookings, id, t, addDays(t, f.nights)).length;
  const list = bookings.filter((b) => !q || (b.ref + b.guestName + b.phone).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <Title sub="Create a walk-in stay or open any booking to check in, check out, move rooms and manage the folio.">Bookings and walk-in</Title>
      <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-4">
        <div><label className="label" htmlFor="w-t">Room type</label><select id="w-t" className="input" value={f.typeId} onChange={(e) => setF({ ...f, typeId: e.target.value })}>{ROOM_TYPES.map((x) => <option key={x.id} value={x.id}>{x.name} {fmt(x.price)} ({freeNow(x.id)} ready)</option>)}</select></div>
        <div><label className="label" htmlFor="w-n">Nights</label><input id="w-n" type="number" min={1} max={30} className="input" value={f.nights} onChange={(e) => setF({ ...f, nights: +e.target.value || 1 })} /></div>
        <div><label className="label" htmlFor="w-g">Guest name</label><input id="w-g" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="w-p">Phone</label><input id="w-p" className="input" placeholder="0803 123 4567" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div><label className="label" htmlFor="w-e">Email (optional)</label><input id="w-e" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><label className="label" htmlFor="w-c">Corporate account</label><select id="w-c" className="input" value={f.corp} onChange={(e) => setF({ ...f, corp: e.target.value })}><option value="">None (standard rate)</option>{corporates.map((c) => <option key={c.id} value={c.id}>{c.name} (-{c.discountPct}%)</option>)}</select></div>
        <div><label className="label" htmlFor="w-y">Collect payment now</label><select id="w-y" className="input" value={f.pay} onChange={(e) => setF({ ...f, pay: e.target.value })}>{['none', 'Cash', 'Bank transfer', 'POS (simulated)'].map((x) => <option key={x}>{x}</option>)}</select></div>
        <label className="flex items-center gap-2 self-end pb-3"><input type="checkbox" checked={f.now} onChange={(e) => setF({ ...f, now: e.target.checked })} /> Check in now</label>
        <button className="btn-primary sm:col-span-4">Create walk-in booking</button>
      </form>
      {note.node}
      <H2>All bookings</H2>
      <input className="input mb-3 max-w-sm" placeholder="Search ref, name or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search bookings" />
      <Table head={['Ref', 'Guest', 'Room', 'Dates', 'Balance', 'Stage']}>
        {list.map((b) => (
          <tr key={b.ref}>
            <td className="td font-mono"><Link className="underline" to={`/staff/booking/${b.ref}`}>{b.ref}</Link></td><td className="td">{b.guestName}</td><td className="td">{roomNo(b.roomId)}</td>
            <td className="td">{fmtDate(b.checkIn)} to {fmtDate(b.checkOut)}</td><td className="td">{b.status === 'cancelled' ? '-' : fmt(Math.max(0, folioOf(b, charges, payments).balance))}</td>
            <td className="td">{b.status === 'cancelled' ? <Badge status="cancelled" /> : b.stage === 'in' ? <Pill s="occupied" /> : b.stage === 'out' ? 'checked out' : <Badge status="confirmed" />}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

export function BookingDetail() {
  const { ref } = useParams();
  const s = useStore();
  const b = s.bookings.find((x) => x.ref === ref);
  const [method, setMethod] = useState('Cash');
  const [moveTo, setMoveTo] = useState('');
  const [rate, setRate] = useState('');
  const [ext, setExt] = useState('');
  const [ch, setCh] = useState({ desc: 'Minibar', amount: '' });
  const note = useNote();
  if (!b) return <Notice kind="error">Booking not found. <Link className="underline" to="/staff/bookings">Back to bookings</Link></Notice>;
  const f = folioOf(b, s.charges, s.payments);
  const t = todayISO();
  const cur = ROOMS.find((r) => r.id === b.roomId)!;
  const movable = ROOMS.filter((r) => r.id !== b.roomId && isRoomFree(s.bookings, r.id, b.checkIn, b.checkOut, b.ref) && sellable(s.roomState[r.id], b.stage ? t : b.checkIn) && (!b.stage || !s.roomState[r.id] || s.roomState[r.id] === 'ready'));
  const limit = maxExtend(s.bookings, b);
  const live = b.status === 'confirmed' && b.stage !== 'out';
  return (
    <div className="space-y-4">
      <Title sub={`${b.guestName} · ${b.phone} · ${b.source}`}>Booking {b.ref}</Title>
      {note.node}
      <div className="card space-y-2">
        <p>Room <b>{cur.number}</b> ({typeOf(cur.typeId).name}) · {fmtDate(b.checkIn)} to {fmtDate(b.checkOut)} ({nightsBetween(b.checkIn, b.checkOut)} nights) · rate {fmt(b.rate ?? typeOf(b.typeId).price)}/night {b.corpId && <span className="chip bg-gold-soft">corporate</span>}</p>
        <p>Stage: <b>{b.status === 'cancelled' ? 'cancelled' : b.stage === 'in' ? 'in-house since ' + fmtTime(b.checkedInAt!) : b.stage === 'out' ? 'checked out ' + fmtTime(b.checkedOutAt!) : 'not arrived'}</b></p>
        <p className="text-sm">Pre-check-in: {b.pre ? `done, arriving ${b.pre.arrival}` : 'not done'}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          {b.status === 'confirmed' && !b.stage && <button className="btn-primary" onClick={() => note.show(s.checkIn(b.ref), 'Checked in. The guest can now use the digital key.')}>Check in</button>}
          {b.stage === 'in' && <><select className="input !w-auto" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Settlement method">{['Cash', 'Bank transfer', 'POS (simulated)'].map((x) => <option key={x}>{x}</option>)}</select>
            <button className="btn-gold" onClick={() => { const r = s.checkOut(b.ref, method); note.show(r, r.ok ? `Checked out. Collected ${fmt(r.paid)}, refunded ${fmt(r.refund)}. Receipt sent, cleaning task created.` : ''); }}>Settle folio and check out</button></>}
        </div>
      </div>

      <div className="card">
        <h3 className="mb-2 font-bold text-brand">Folio</h3>
        <Table head={['Item', 'Amount']}>
          <tr><td className="td">Room and add-ons incl. service charge and VAT</td><td className="td">{fmt(f.room.total)}</td></tr>
          {f.charges.map((c) => <tr key={c.id}><td className="td">{c.kind}: {c.desc} <span className="text-ink-muted">({fmtTime(c.at)})</span></td><td className="td">{fmt(c.amount)}</td></tr>)}
          {s.payments.filter((p) => p.ref === b.ref).map((p) => <tr key={p.id}><td className="td">Payment ({p.method}, {p.kind}) {fmtTime(p.at)}</td><td className="td">{p.status === 'refunded' ? '' : '-'}{fmt(p.amount)}</td></tr>)}
          <tr className="font-bold"><td className="td">Balance due</td><td className="td">{fmt(f.balance)}</td></tr>
        </Table>
      </div>

      {live && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-2"><h3 className="font-bold text-brand">Move or upgrade room</h3>
            <select className="input" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} aria-label="New room"><option value="">Choose a ready room</option>{movable.map((r) => <option key={r.id} value={r.id}>{r.number} {typeOf(r.typeId).name} {fmt(typeOf(r.typeId).price)}</option>)}</select>
            <button className="btn-outline" disabled={!moveTo} onClick={() => { const r = s.moveRoom(b.ref, moveTo); note.show(r, r.ok ? `Room changed. Rate difference ${fmt(r.diff)} added to the folio.` : ''); setMoveTo(''); }}>Move room</button></div>
          <div className="card space-y-2"><h3 className="font-bold text-brand">Change nightly rate</h3>
            <input className="input" type="number" min={1} placeholder="New rate in ₦" value={rate} onChange={(e) => setRate(e.target.value)} aria-label="New rate" />
            <button className="btn-outline" disabled={!rate} onClick={() => { note.show(s.changeRate(b.ref, +rate), 'Rate changed and logged.'); setRate(''); }}>Apply rate</button></div>
          <div className="card space-y-2"><h3 className="font-bold text-brand">Extend stay</h3>
            <input className="input" type="date" min={addDays(b.checkOut, 1)} value={ext} onChange={(e) => setExt(e.target.value)} aria-label="New check-out" />
            {ext > b.checkOut && <p className="text-sm">Extra cost: {fmt(stayTotal({ ...b, checkOut: ext }).total - f.room.total)}{limit && ext > limit ? ` (room reserved from ${limit})` : ''}</p>}
            <button className="btn-outline" disabled={!ext} onClick={() => { const r = s.extendStay(b.ref, ext); note.show(r, r.ok ? `Extended. ${fmt(r.added)} added to the folio.` : ''); }}>Extend</button></div>
          {b.stage === 'in' && <div className="card space-y-2"><h3 className="font-bold text-brand">Add charge (extras, minibar, laundry)</h3>
            <input className="input" value={ch.desc} onChange={(e) => setCh({ ...ch, desc: e.target.value })} aria-label="Description" />
            <input className="input" type="number" min={1} placeholder="Amount in ₦" value={ch.amount} onChange={(e) => setCh({ ...ch, amount: e.target.value })} aria-label="Amount" />
            <button className="btn-outline" disabled={!(+ch.amount > 0)} onClick={() => { s.addCharge(b.ref, 'extra', ch.desc, +ch.amount); setCh({ ...ch, amount: '' }); note.say('Charge added to the folio.'); }}>Add to folio</button></div>}
        </div>
      )}
    </div>
  );
}

import { LoyaltyCard } from './Extras';
export function Guests() {
  const { bookings, charges, payments, notes, setNote } = useStore();
  const [sel, setSel] = useState('');
  const byPhone = Object.values(bookings.reduce<Record<string, typeof bookings>>((a, b) => ({ ...a, [b.phone]: [...(a[b.phone] ?? []), b] }), {}));
  const stays = byPhone.find((x) => x[0].phone === sel);
  return (
    <div>
      <Title sub="Profiles are built from bookings. Notes are visible to front desk staff only.">Guest profiles</Title>
      <Table head={['Guest', 'Phone', 'Stays', 'Spend', '']}>
        {byPhone.map((g) => (
          <tr key={g[0].phone}><td className="td">{g[0].guestName}</td><td className="td">{g[0].phone}</td><td className="td">{g.length}</td>
            <td className="td">{fmt(g.reduce((x, b) => x + folioOf(b, charges, payments).total, 0))}</td><td className="td"><button className="underline" onClick={() => setSel(g[0].phone)}>Open</button></td></tr>
        ))}
      </Table>
      {stays && (
        <div className="card mt-4 space-y-3">
          <h3 className="text-lg font-bold text-brand">{stays[0].guestName}</h3>
          <p className="text-sm">{stays[0].email} · {stays[0].phone}</p>
          <LoyaltyCard phone={stays[0].phone} />
          {stays.map((b) => <p key={b.ref} className="text-sm"><Link className="underline" to={`/staff/booking/${b.ref}`}>{b.ref}</Link> · Room {roomNo(b.roomId)} · {fmtDate(b.checkIn)} to {fmtDate(b.checkOut)} · {b.stage ?? b.status}</p>)}
          <label className="label" htmlFor="gn">Notes (preferences, VIP, allergies)</label>
          <textarea id="gn" className="input" rows={3} value={notes[sel] ?? ''} onChange={(e) => setNote(sel, e.target.value)} />
        </div>
      )}
    </div>
  );
}

export function NightAudit() {
  const s = useStore();
  const t = todayISO();
  const note = useNote();
  const inh = s.bookings.filter((b) => b.stage === 'in');
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }) === t;
  const pays = s.payments.filter((p) => day(p.at));
  const collected = pays.reduce((x, p) => x + (p.status === 'success' ? p.amount : p.status === 'refunded' ? -p.amount : 0), 0);
  const roomRev = inh.reduce((x, b) => x + Math.round(stayTotal(b).total / Math.max(1, nightsBetween(b.checkIn, b.checkOut))), 0);
  const fnb = s.orders.filter((o) => day(o.at)).reduce((x, o) => x + o.total, 0);
  const ex: string[] = [
    ...s.bookings.filter((b) => b.stage === 'in' && b.checkOut <= t).map((b) => `${b.ref} (${b.guestName}) was due out and is still in-house, balance ${fmt(Math.max(0, folioOf(b, s.charges, s.payments).balance))}`),
    ...s.bookings.filter((b) => b.status === 'confirmed' && !b.stage && b.checkIn < t && b.checkOut > t).map((b) => `${b.ref} (${b.guestName}) no-show, arrival was ${fmtDate(b.checkIn)}`),
    ...s.bookings.filter((b) => b.stage === 'in' && folioOf(b, s.charges, s.payments).balance > 0 && b.checkOut > t).map((b) => `${b.ref} has an unpaid balance of ${fmt(folioOf(b, s.charges, s.payments).balance)}`),
    ...Object.entries(s.roomState).filter(([, v]) => v !== 'ready').map(([id, v]) => `Room ${roomNo(id)} is ${v === 'ooo' ? 'out of order' : v}`),
    ...s.feedback.filter((x) => x.status === 'open').map((x) => `Open complaint from room ${x.room}`),
  ];
  const closed = s.closedDays.find((c) => c.date === t);
  return (
    <div>
      <Title sub={`Day ${fmtDate(t)}. Review totals and exceptions, then close the day.`}>Night audit</Title>
      <div className="grid gap-4 sm:grid-cols-4"><Stat l="In-house rooms" v={`${inh.length} / ${ROOMS.length}`} /><Stat l="Room revenue tonight" v={fmt(roomRev)} /><Stat l="Cash and payments today" v={fmt(collected)} /><Stat l="Restaurant sales today" v={fmt(fnb)} /></div>
      <H2>Exceptions ({ex.length})</H2>
      <div className="card divide-y divide-line">{ex.length ? ex.map((e) => <p key={e} className="py-2 text-sm">{e}</p>) : <p className="text-sm">No exceptions.</p>}</div>
      <div className="mt-4">{note.node}
        {closed ? <Notice kind="ok">Day closed by {closed.by} at {fmtTime(closed.at)}. Pre-arrival reminders were sent for tomorrow.</Notice>
          : <button className="btn-primary" onClick={() => note.show(s.closeDay(), 'Day closed, audit logged and reminders sent.')}>Close day</button>}</div>
      {s.closedDays.length > 0 && <><H2>Closed days</H2><Table head={['Date', 'Closed by', 'Revenue', 'Collected', 'Sales', 'Exceptions']}>{s.closedDays.map((c) => <tr key={c.date}><td className="td">{fmtDate(c.date)}</td><td className="td">{c.by}</td><td className="td">{fmt(c.revenue)}</td><td className="td">{fmt(c.collected)}</td><td className="td">{fmt(c.sales)}</td><td className="td">{c.exceptions}</td></tr>)}</Table></>}
    </div>
  );
}

export function Corporate() {
  const { corporates, bookings, charges, payments, addCorp } = useStore();
  const [f, setF] = useState({ name: '', contact: '', discountPct: 10, terms: '30 days' });
  const [inv, setInv] = useState('');
  const c = corporates.find((x) => x.id === inv);
  const rows = c ? bookings.filter((b) => b.corpId === c.id && b.status === 'confirmed') : [];
  const total = rows.reduce((x, b) => x + folioOf(b, charges, payments).total, 0);
  return (
    <div>
      <Title sub="Agreed discounts apply to the nightly rate on walk-in bookings made against the account.">Corporate accounts</Title>
      <Table head={['Company', 'Contact', 'Agreed rate', 'Terms', '']}>
        {corporates.map((x) => <tr key={x.id}><td className="td">{x.name}</td><td className="td">{x.contact}</td><td className="td">{x.discountPct}% off rack rate</td><td className="td">{x.terms}</td><td className="td"><button className="underline" onClick={() => setInv(x.id)}>Invoice</button></td></tr>)}
      </Table>
      <form className="card mt-4 grid gap-3 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); if (f.name) { addCorp(f); setF({ ...f, name: '', contact: '' }); } }}>
        <input className="input" placeholder="Company name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Company name" />
        <input className="input" placeholder="Contact and phone" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} aria-label="Contact" />
        <input className="input" type="number" min={1} max={50} value={f.discountPct} onChange={(e) => setF({ ...f, discountPct: +e.target.value })} aria-label="Discount percent" />
        <input className="input" value={f.terms} onChange={(e) => setF({ ...f, terms: e.target.value })} aria-label="Payment terms" />
        <button className="btn-primary">Add account</button>
      </form>
      {c && (
        <div className="card mt-6">
          <div className="flex justify-between"><h3 className="text-lg font-bold text-brand">Invoice: {c.name}</h3><button className="btn-outline !min-h-0 !py-1 print:hidden" onClick={() => window.print()}>Print</button></div>
          <p className="mb-3 text-sm text-ink-muted">Baqsom Hotel · payment terms {c.terms} · {fmtDate(todayISO())}</p>
          <Table head={['Booking', 'Guest', 'Stay', 'Amount']}>{rows.map((b) => <tr key={b.ref}><td className="td font-mono">{b.ref}</td><td className="td">{b.guestName}</td><td className="td">{fmtDate(b.checkIn)} to {fmtDate(b.checkOut)}</td><td className="td">{fmt(folioOf(b, charges, payments).total)}</td></tr>)}</Table>
          <p className="mt-3 text-right text-lg font-bold text-brand">Total {fmt(total)}</p>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { addDays, fmt, fmtDate, fmtTime, todayISO } from '../lib';
import { folioOf, LAUNDRY_PRICE, maxExtend, roomNo, stayTotal } from '../ops';
import { useStore } from '../store';
import { Notice, Title } from '../components/ui';
import { H2, useNote } from '../components/bits';
import { typeOf } from '../data';
import { LoyaltyCard } from './staff/Extras';

function useLookup() {
  const { bookings, setStayRef } = useStore();
  const [sp] = useSearchParams();
  const [ref, setRef] = useState(sp.get('ref') || '');
  const [contact, setContact] = useState('');
  const [err, setErr] = useState('');
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const c = contact.trim().toLowerCase().replace(/[\s-]/g, '');
    const f = bookings.find((x) => x.ref === ref.trim().toUpperCase());
    if (f && c && f.status === 'confirmed' && (f.email.toLowerCase() === c || f.phone.replace('+234', '0') === c.replace('+234', '0'))) { setErr(''); setStayRef(f.ref); } else setErr('No booking matches that reference and email or phone.');
  };
  const form = (
    <form onSubmit={go} className="card grid gap-3 sm:grid-cols-3">
      <div><label className="label" htmlFor="s-r">Booking reference</label><input id="s-r" className="input" placeholder="BQS-XXXXXX" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
      <div><label className="label" htmlFor="s-c">Email or phone used</label><input id="s-c" className="input" value={contact} onChange={(e) => setContact(e.target.value)} /></div>
      <button className="btn-primary self-end">Open my stay</button>
      {err && <div className="sm:col-span-3"><Notice kind="error">{err}</Notice></div>}
      <p className="text-xs text-ink-muted sm:col-span-3">Demo: try BQS-D4E5F6 with aisha@example.ng (arrives today) or BQS-A1B2C3 with chinedu@example.ng (already in-house).</p>
    </form>
  );
  return form;
}

export function Stay() {
  const s = useStore();
  const b = s.bookings.find((x) => x.ref === s.stayRef);
  const lookup = useLookup();
  const note = useNote();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [pieces, setPieces] = useState(3);
  const [ext, setExt] = useState('');
  const [pre, setPre] = useState({ name: '', phone: '', arrival: '14:00', consent: false });
  const [fb, setFb] = useState({ rating: 5, comment: '', complaint: false });
  const [done, setDone] = useState('');
  if (!b) return <div className="mx-auto max-w-3xl"><Title sub="Find your booking to pre-check-in, order food, request services and check out.">My stay</Title>{lookup}</div>;

  const t = todayISO();
  const f = folioOf(b, s.charges, s.payments);
  const lines = s.menu.filter((m) => cart[m.id]).map((m) => ({ name: m.name, price: m.price, qty: cart[m.id] }));
  const cartTotal = lines.reduce((x, l) => x + l.price * l.qty, 0);
  const myOrders = s.orders.filter((o) => o.ref === b.ref);
  const limit = maxExtend(s.bookings, b);
  const inn = b.stage === 'in';
  const out = b.stage === 'out';

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Title sub={`${b.guestName} · ${fmtDate(b.checkIn)} to ${fmtDate(b.checkOut)} · ${typeOf(b.typeId).name}`}>My stay · {b.ref}</Title>
      <button className="text-sm underline" onClick={() => s.setStayRef(null)}>Look up a different booking</button>
      {note.node}
      <div className="card"><LoyaltyCard phone={b.phone} /></div>

      {!b.stage && (
        <div className="card space-y-3">
          <h2 className="text-lg font-bold text-brand">Online pre-check-in</h2>
          {b.pre ? <Notice kind="ok">Pre-check-in done. Expected arrival {b.pre.arrival}. We never ask for ID numbers here; bring your ID to the desk if asked.</Notice> : (
            <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (!pre.consent || !pre.name || !pre.phone) return note.show({ ok: false, error: 'Enter your name and phone and tick the consent box.' }, ''); s.prCheckin(b.ref, pre); }}>
              <div><label className="label" htmlFor="p-n">Full name</label><input id="p-n" className="input" value={pre.name} onChange={(e) => setPre({ ...pre, name: e.target.value })} /></div>
              <div><label className="label" htmlFor="p-p">Phone</label><input id="p-p" className="input" value={pre.phone} onChange={(e) => setPre({ ...pre, phone: e.target.value })} /></div>
              <div><label className="label" htmlFor="p-a">Arrival time</label><input id="p-a" type="time" className="input" value={pre.arrival} onChange={(e) => setPre({ ...pre, arrival: e.target.value })} /></div>
              <label className="flex items-start gap-2 text-sm sm:col-span-3"><input type="checkbox" className="mt-1" checked={pre.consent} onChange={(e) => setPre({ ...pre, consent: e.target.checked })} /> I agree to Baqsom Hotel keeping these details for my stay (NDPA 2023).</label>
              <button className="btn-primary sm:col-span-3">Submit pre-check-in</button>
            </form>
          )}
          <Link to={`/kiosk?ref=${b.ref}`} className="btn-gold">Open self check-in kiosk</Link>
        </div>
      )}

      {inn && (
        <div className="card flex flex-wrap items-center gap-6">
          <div className="rounded-xl bg-white p-3"><QRCodeSVG value={`BAQSOM-KEY|${b.ref}|room-${roomNo(b.roomId)}|${b.checkOut}`} size={140} /></div>
          <div><h2 className="text-lg font-bold text-brand">Digital room key</h2><p>Room <b>{roomNo(b.roomId)}</b>, valid until {fmtDate(b.checkOut)} 12:00 noon.</p><p className="text-sm text-ink-muted">Simulated key. Hold it to the door reader.</p></div>
        </div>
      )}

      {inn && (
        <div className="card space-y-3">
          <h2 className="text-lg font-bold text-brand">Room service</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {s.menu.map((m) => (
              <div key={m.id} className={`flex items-center justify-between rounded-xl border border-line p-2 text-sm ${m.soldOut ? 'opacity-50' : ''}`}>
                <span>{m.name}<br /><b>{fmt(m.price)}</b>{m.soldOut && ' · sold out'}</span>
                <span className="flex items-center gap-2"><button className="btn-outline !min-h-0 !px-3 !py-1" disabled={!cart[m.id]} onClick={() => setCart({ ...cart, [m.id]: cart[m.id] - 1 })} aria-label={`Less ${m.name}`}>−</button>{cart[m.id] ?? 0}<button className="btn-outline !min-h-0 !px-3 !py-1" disabled={m.soldOut} onClick={() => setCart({ ...cart, [m.id]: (cart[m.id] ?? 0) + 1 })} aria-label={`More ${m.name}`}>+</button></span>
              </div>
            ))}
          </div>
          <button className="btn-primary" disabled={!lines.length} onClick={() => { const r = s.placeOrder({ kind: 'room', where: 'Room ' + roomNo(b.roomId), ref: b.ref, lines, pay: 'room' }); note.show(r, `Order placed (${fmt(cartTotal)}), charged to your room. The kitchen has it.`); if (r.ok) setCart({}); }}>Order {lines.length ? fmt(cartTotal) : ''} to my room</button>
          {myOrders.map((o) => <p key={o.id} className="text-sm">{o.id}: {o.lines.map((l) => `${l.qty} × ${l.name}`).join(', ')} <b>({o.status})</b></p>)}
        </div>
      )}

      {inn && (
        <div className="card space-y-3">
          <h2 className="text-lg font-bold text-brand">Housekeeping and laundry</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-outline" onClick={() => note.show(s.request(b.ref, 'Extra towels'), 'Request sent to housekeeping.')}>Extra towels</button>
            <button className="btn-outline" onClick={() => note.show(s.request(b.ref, 'Room cleaning'), 'Request sent to housekeeping.')}>Clean my room</button>
            <span className="ml-2 flex items-center gap-2"><input type="number" min={1} max={30} className="input !w-20" value={pieces} onChange={(e) => setPieces(+e.target.value || 1)} aria-label="Laundry pieces" />
              <button className="btn-outline" onClick={() => note.show(s.request(b.ref, `Laundry pickup (${pieces} pieces)`, pieces), `Laundry requested, ${fmt(pieces * LAUNDRY_PRICE)} added to your bill.`)}>Laundry ({fmt(LAUNDRY_PRICE)} a piece)</button></span>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="mb-2 text-lg font-bold text-brand">Live bill</h2>
        <p className="flex justify-between text-sm"><span>Room and add-ons</span><span>{fmt(f.room.total)}</span></p>
        {f.charges.map((c) => <p key={c.id} className="flex justify-between text-sm"><span>{c.desc}</span><span>{fmt(c.amount)}</span></p>)}
        <p className="flex justify-between text-sm"><span>Paid so far</span><span>-{fmt(f.paid)}</span></p>
        <p className="flex justify-between border-t border-line pt-2 text-lg font-bold text-brand"><span>Balance</span><span>{fmt(f.balance)}</span></p>
      </div>

      {!out && b.status === 'confirmed' && (
        <div className="card space-y-3">
          <h2 className="text-lg font-bold text-brand">Extend my stay</h2>
          <input type="date" className="input max-w-xs" min={addDays(b.checkOut, 1)} value={ext} onChange={(e) => setExt(e.target.value)} aria-label="New check-out date" />
          {ext > b.checkOut && <p className="text-sm">{limit && ext > limit ? `Not available: your room is reserved from ${fmtDate(limit)}.` : `Extra cost: ${fmt(stayTotal({ ...b, checkOut: ext }).total - f.room.total)}`}</p>}
          <button className="btn-outline" disabled={!ext} onClick={() => { const r = s.extendStay(b.ref, ext); note.show(r, r.ok ? `Stay extended to ${fmtDate(ext)}. ${fmt(r.added)} added to your bill.` : ''); }}>Extend</button>
        </div>
      )}

      {inn && (
        <div className="card space-y-3">
          <h2 className="text-lg font-bold text-brand">Express checkout</h2>
          <p className="text-sm">{f.balance > 0 ? `Pay ${fmt(f.balance)} (simulated, no real card is charged).` : 'Nothing to pay.'} Leave your key in the room. A receipt is sent by SMS and email.</p>
          <button className="btn-gold" onClick={() => { const r = s.checkOut(b.ref, 'Card (simulated)'); note.show(r, 'You are checked out. Receipt sent. Thank you for staying with us!'); if (r.ok) setDone('out'); }}>Check out now</button>
        </div>
      )}

      {(inn || out) && (
        <div className="card space-y-3">
          <h2 className="text-lg font-bold text-brand">Rate your stay or tell us a problem</h2>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} className={`text-3xl ${n <= fb.rating ? 'text-gold' : 'text-line'}`} onClick={() => setFb({ ...fb, rating: n })} aria-label={`${n} stars`}>★</button>)}</div>
          <textarea className="input" rows={2} placeholder="Comments" value={fb.comment} onChange={(e) => setFb({ ...fb, comment: e.target.value })} aria-label="Comments" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={fb.complaint} onChange={(e) => setFb({ ...fb, complaint: e.target.checked })} /> This is a complaint, please contact me</label>
          <button className="btn-outline" onClick={() => { s.addFeedback({ ref: b.ref, rating: fb.rating, comment: fb.comment || '(no comment)', kind: fb.complaint ? 'complaint' : 'rating' }); note.say('Thank you. The manager has your feedback.'); setFb({ rating: 5, comment: '', complaint: false }); }}>Send</button>
        </div>
      )}
      {out && !done && <Notice kind="info">You checked out on {b.checkedOutAt && fmtTime(b.checkedOutAt)}. We hope to see you again.</Notice>}
      {!b.stage && b.checkIn > t && <Notice kind="info">Room service, key and requests unlock once you are checked in on {fmtDate(b.checkIn)}.</Notice>}
      <H2>Need help?</H2><p className="text-sm">Call reception on the room phone or {'+234 803 555 0142'}.</p>
    </div>
  );
}

export function Kiosk() {
  const { bookings, checkIn, setStayRef } = useStore();
  const [sp] = useSearchParams();
  const [ref, setRef] = useState(sp.get('ref') || '');
  const [res, setRes] = useState<{ ok: boolean; t: string } | null>(null);
  return (
    <div className="mx-auto max-w-xl space-y-5 text-center">
      <Title sub="Touch to check yourself in. No ID numbers or card details are collected.">Self check-in kiosk</Title>
      <div className="card space-y-4 !p-8">
        <label className="label text-lg" htmlFor="k-r">Type your booking reference</label>
        <input id="k-r" className="input text-center text-2xl" placeholder="BQS-XXXXXX" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} />
        <button className="btn-primary w-full !py-5 text-xl" onClick={() => {
          const b = bookings.find((x) => x.ref === ref.trim());
          if (!b) return setRes({ ok: false, t: 'We could not find that reference. Please see reception.' });
          const r = checkIn(b.ref);
          if (r.ok) { setStayRef(b.ref); setRes({ ok: true, t: `Welcome, ${b.guestName.split(' ')[0]}! Room ${roomNo(b.roomId)} is ready. Your digital key is in My stay.` }); } else setRes({ ok: false, t: r.error });
        }}>Check me in</button>
        {res && <Notice kind={res.ok ? 'ok' : 'error'}>{res.t}</Notice>}
        {res?.ok && <Link to="/stay" className="btn-gold w-full">Show my digital key</Link>}
      </div>
    </div>
  );
}

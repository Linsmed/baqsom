import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { typeOf } from '../data';
import { addDays, fmt, fmtDate, nightsBetween, paidOf, refundFor, todayISO } from '../lib';
import { bookingTotal, useStore } from '../store';
import { CANCELLATION_POLICY } from '../settings';
import { Badge, Breakdown, Notice, Title } from '../components/ui';

export function Manage() {
  const [sp] = useSearchParams();
  const { bookings, payments, modifyBooking, cancelBooking } = useStore();
  const [ref, setRef] = useState(sp.get('ref') || '');
  const [contact, setContact] = useState('');
  const [foundRef, setFoundRef] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ k: 'error' | 'ok'; t: string } | null>(null);
  const [edit, setEdit] = useState<{ checkIn: string; checkOut: string; adults: number; children: number } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const b = bookings.find((x) => x.ref === foundRef);

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    const c = contact.trim().toLowerCase().replace(/[\s-]/g, '');
    const f = bookings.find((x) => x.ref === ref.trim().toUpperCase());
    const ok = f && c && (f.email.toLowerCase() === c || f.phone.replace('+234', '0') === c.replace('+234', '0'));
    if (!ok) { setFoundRef(null); return setMsg({ k: 'error', t: 'No booking matches that reference and email or phone.' }); }
    setFoundRef(f.ref); setMsg(null); setEdit(null); setConfirmCancel(false);
  };

  const paid = b ? paidOf(payments, b.ref) : 0;
  const total = b ? bookingTotal(b) : null;
  const preview = b ? refundFor(typeOf(b.typeId).price, paid, b.checkIn) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <Title sub="Look up a booking with its reference and the email or phone used. Try BQS-A1B2C3 with chinedu@example.ng.">Manage my booking</Title>
      <form onSubmit={lookup} className="card grid gap-3 sm:grid-cols-3">
        <div><label className="label" htmlFor="m-r">Booking reference</label><input id="m-r" className="input" placeholder="BQS-XXXXXX" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
        <div><label className="label" htmlFor="m-c">Email or phone</label><input id="m-c" className="input" value={contact} onChange={(e) => setContact(e.target.value)} /></div>
        <button className="btn-primary self-end">Find booking</button>
      </form>
      {msg && <div className="mt-4"><Notice kind={msg.k}>{msg.t}</Notice></div>}

      {b && total && (
        <div className="card mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-serif text-2xl font-bold text-brand">{b.ref}</p><p className="text-sm text-ink-muted">{b.guestName} · {typeOf(b.typeId).name}</p></div>
            <Badge status={b.status} />
          </div>
          <p>{fmtDate(b.checkIn)} to {fmtDate(b.checkOut)} ({nightsBetween(b.checkIn, b.checkOut)} nights) · {b.adults + b.children} guest(s)</p>
          <Breakdown p={total} />
          <p className="text-sm">Paid: <b>{fmt(paid)}</b> · Balance: <b>{b.status === 'confirmed' ? fmt(Math.max(0, total.total - paid)) : fmt(0)}</b></p>

          {b.status === 'confirmed' && (
            <>
              <div className="flex flex-wrap gap-3">
                <Link to={`/confirmation/${b.ref}`} className="btn-outline">View confirmation and QR</Link>
                <Link to={`/pay/${b.ref}`} className="btn-gold">Pay</Link>
                <button className="btn-outline" onClick={() => setEdit({ checkIn: b.checkIn, checkOut: b.checkOut, adults: b.adults, children: b.children })}>Modify</button>
                <button className="btn-danger" onClick={() => setConfirmCancel(true)}>Cancel booking</button>
              </div>

              {edit && (
                <div className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-4">
                  <div><label className="label" htmlFor="e-i">Check-in</label><input id="e-i" type="date" className="input" min={todayISO()} value={edit.checkIn} onChange={(e) => setEdit({ ...edit, checkIn: e.target.value, checkOut: e.target.value >= edit.checkOut ? addDays(e.target.value, 1) : edit.checkOut })} /></div>
                  <div><label className="label" htmlFor="e-o">Check-out</label><input id="e-o" type="date" className="input" min={addDays(edit.checkIn, 1)} value={edit.checkOut} onChange={(e) => setEdit({ ...edit, checkOut: e.target.value })} /></div>
                  <div><label className="label" htmlFor="e-a">Adults</label><select id="e-a" className="input" value={edit.adults} onChange={(e) => setEdit({ ...edit, adults: +e.target.value })}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></div>
                  <div><label className="label" htmlFor="e-c">Children</label><select id="e-c" className="input" value={edit.children} onChange={(e) => setEdit({ ...edit, children: +e.target.value })}>{[0, 1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></div>
                  <button className="btn-primary sm:col-span-4" onClick={() => {
                    const r = modifyBooking(b.ref, edit);
                    setMsg(r.ok ? { k: 'ok', t: 'Booking updated. The price was recalculated.' } : { k: 'error', t: r.error });
                    if (r.ok) setEdit(null);
                  }}>Save changes</button>
                </div>
              )}

              {confirmCancel && preview && (
                <div className="space-y-3 rounded-xl border border-red-300 p-4">
                  <p className="text-sm">{CANCELLATION_POLICY}</p>
                  <p className="font-semibold">{preview.free ? 'Free cancellation applies.' : `The first night (${fmt(preview.kept)}) is kept.`} Refund to original method: {fmt(preview.refund)}.</p>
                  <div className="flex gap-3">
                    <button className="btn-danger" onClick={() => {
                      const r = cancelBooking(b.ref);
                      setConfirmCancel(false);
                      setMsg(r.ok ? { k: 'ok', t: `Booking cancelled. Refund of ${fmt(r.refund)} initiated (simulated).` } : { k: 'error', t: r.error });
                    }}>Yes, cancel</button>
                    <button className="btn-outline" onClick={() => setConfirmCancel(false)}>Keep booking</button>
                  </div>
                </div>
              )}
            </>
          )}
          <p className="text-xs text-ink-muted">{CANCELLATION_POLICY}</p>
        </div>
      )}
    </div>
  );
}

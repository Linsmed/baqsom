import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ROOMS, ROOM_TYPES, typeOf } from '../data';
import { addDays, calcPrice, fmt, fmtDate, freeRooms, nightsBetween, paidOf, promoPct, todayISO } from '../lib';
import { bookingTotal, useStore } from '../store';
import { sellable } from '../ops';
import { SETTINGS, CANCELLATION_POLICY } from '../settings';
import { Badge, Breakdown, Notice, Placeholder, Title } from '../components/ui';

export function Book() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { bookings, createBooking, roomState } = useStore();
  const [inD, setIn] = useState(sp.get('in') || addDays(todayISO(), 1));
  const [outD, setOut] = useState(sp.get('out') || addDays(todayISO(), 3));
  const [adults, setAdults] = useState(+(sp.get('adults') || 2));
  const [children, setChildren] = useState(0);
  const [searched, setSearched] = useState(!!sp.get('in') || !!sp.get('type'));
  const [chosen, setChosen] = useState<string | null>(sp.get('type'));
  const [cmp, setCmp] = useState<string[]>([]);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [promoIn, setPromoIn] = useState(sp.get('promo') || '');
  const [promo, setPromo] = useState<string | undefined>(promoPct(sp.get('promo') || '') !== undefined ? sp.get('promo')!.trim().toUpperCase() : undefined);
  const [promoErr, setPromoErr] = useState('');
  const [g, setG] = useState({ name: '', phone: '', email: '' });
  const [err, setErr] = useState('');

  const nights = nightsBetween(inD, outD);
  const dateErr = inD < todayISO() ? 'Check-in cannot be in the past.' : nights < 1 ? 'Check-out must be after check-in.' : nights > SETTINGS.maxNights ? `Maximum stay is ${SETTINGS.maxNights} nights.` : '';
  const guests = adults + children;
  const avail = (id: string) => (dateErr ? 0 : freeRooms(ROOMS.filter((r) => sellable(roomState[r.id], inD)), bookings, id, inD, outD).length);

  const applyPromo = () => {
    if (promoPct(promoIn) === undefined) { setPromo(undefined); setPromoErr('Invalid promo code. Try WELCOME10.'); }
    else { setPromo(promoIn.trim().toUpperCase()); setPromoErr(''); }
  };
  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const confirm = () => {
    const r = createBooking({ typeId: chosen!, checkIn: inD, checkOut: outD, adults, children, addOns, promo, guestName: g.name, phone: g.phone, email: g.email });
    if (!r.ok) return setErr(r.error);
    nav(`/confirmation/${r.booking.ref}`);
  };

  const type = chosen ? typeOf(chosen) : null;

  return (
    <div>
      <Title sub="Pick your dates, compare rooms and book. Availability updates live from the shared demo store.">Book your stay</Title>

      <form className="card grid gap-3 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); setSearched(true); setChosen(null); }}>
        <div><label className="label" htmlFor="b-in">Check-in</label><input id="b-in" type="date" className="input" min={todayISO()} value={inD} onChange={(e) => { setIn(e.target.value); if (e.target.value >= outD) setOut(addDays(e.target.value, 1)); }} /></div>
        <div><label className="label" htmlFor="b-out">Check-out</label><input id="b-out" type="date" className="input" min={addDays(inD, 1)} value={outD} onChange={(e) => setOut(e.target.value)} /></div>
        <div><label className="label" htmlFor="b-a">Adults</label><select id="b-a" className="input" value={adults} onChange={(e) => setAdults(+e.target.value)}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></div>
        <div><label className="label" htmlFor="b-c">Children</label><select id="b-c" className="input" value={children} onChange={(e) => setChildren(+e.target.value)}>{[0, 1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></div>
        <button className="btn-primary self-end" disabled={!!dateErr}>Search</button>
        {dateErr && <div className="sm:col-span-5"><Notice kind="error">{dateErr}</Notice></div>}
      </form>

      {searched && !dateErr && !chosen && (
        <section className="mt-6">
          <h2 className="mb-3 text-xl font-bold text-brand">{nights} night{nights > 1 ? 's' : ''}, {fmtDate(inD)} to {fmtDate(outD)}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {ROOM_TYPES.map((t) => {
              const n = avail(t.id);
              const fits = guests <= t.capacity;
              return (
                <div key={t.id} className="card flex flex-col gap-2">
                  <div className="flex items-start gap-3">
                    <Placeholder label={`${t.name} photo`} hue={t.hue} className="h-24 w-28 shrink-0" />
                    <div>
                      <h3 className="text-lg font-bold">{t.name}</h3>
                      <p className="text-sm text-ink-muted">Sleeps {t.capacity} · {t.beds}</p>
                      <p className="font-semibold text-brand">{fmt(t.price)} / night</p>
                    </div>
                  </div>
                  <p className={`text-sm font-medium ${n === 0 ? 'text-red-600' : n <= 1 ? 'text-amber-600' : 'text-green-700 dark:text-green-400'}`}>
                    {n === 0 ? 'Sold out for these dates' : `${n} room${n > 1 ? 's' : ''} available`}{!fits && ` · too small for ${guests} guests`}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center gap-3">
                    <button className="btn-primary" disabled={n === 0 || !fits} onClick={() => setChosen(t.id)}>Select</button>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={cmp.includes(t.id)} disabled={!cmp.includes(t.id) && cmp.length >= 3} onChange={() => setCmp(toggle(cmp, t.id))} />Compare</label>
                  </div>
                </div>
              );
            })}
          </div>
          {cmp.length >= 2 && (
            <div className="card mt-6 overflow-x-auto">
              <h3 className="mb-2 font-bold text-brand">Room comparison</h3>
              <table className="w-full min-w-[480px] text-sm">
                <thead><tr><th className="th" />{cmp.map((id) => <th key={id} className="th">{typeOf(id).name}</th>)}</tr></thead>
                <tbody>
                  {([['Price / night', (t) => fmt(t.price)], ['Total for stay', (t) => fmt(calcPrice(t.price, nights, []).total)], ['Sleeps', (t) => String(t.capacity)], ['Beds', (t) => t.beds], ['Size', (t) => t.size], ['Features', (t) => t.features.join(', ')], ['Available', (t) => String(avail(t.id))]] as [string, (t: typeof ROOM_TYPES[0]) => string][]).map(([l, f]) => (
                    <tr key={l} className="border-t border-line"><td className="td font-medium">{l}</td>{cmp.map((id) => <td key={id} className="td">{f(typeOf(id))}</td>)}</tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-ink-muted">Totals include service charge and VAT, without add-ons.</p>
            </div>
          )}
          <p className="mt-4 text-sm">Need many rooms or a hall? <Link to="/group" className="underline">Send a group or event enquiry</Link>.</p>
        </section>
      )}

      {chosen && type && !dateErr && (
        <section className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <div className="card">
              <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{type.name}</h2><button className="text-sm underline" onClick={() => setChosen(null)}>Change room</button></div>
              <p className="text-sm text-ink-muted">{fmtDate(inD)} to {fmtDate(outD)} · {adults} adult{adults > 1 ? 's' : ''}{children ? `, ${children} child${children > 1 ? 'ren' : ''}` : ''}</p>
            </div>
            <div className="card">
              <h3 className="mb-2 font-bold text-brand">Add-ons</h3>
              {SETTINGS.addOns.map((a) => (
                <label key={a.id} className="flex min-h-[48px] items-center gap-3 border-t border-line first:border-0">
                  <input type="checkbox" className="h-5 w-5" checked={addOns.includes(a.id)} onChange={() => setAddOns(toggle(addOns, a.id))} />
                  <span className="flex-1">{a.label}</span><span className="text-sm text-ink-muted">{fmt(a.price)} {a.unit}</span>
                </label>
              ))}
            </div>
            <div className="card">
              <h3 className="mb-2 font-bold text-brand">Promo code</h3>
              <div className="flex gap-2"><input className="input" aria-label="Promo code" placeholder="WELCOME10" value={promoIn} onChange={(e) => setPromoIn(e.target.value)} /><button className="btn-outline" onClick={applyPromo}>Apply</button></div>
              {promoErr && <p className="mt-2 text-sm text-red-600" role="alert">{promoErr}</p>}
              {promo && <p className="mt-2 text-sm text-green-700 dark:text-green-400">Code {promo} applied: {promoPct(promo)}% off.</p>}
            </div>
            <div className="card grid gap-3 sm:grid-cols-2">
              <h3 className="font-bold text-brand sm:col-span-2">Guest details</h3>
              <div className="sm:col-span-2"><label className="label" htmlFor="g-n">Full name</label><input id="g-n" className="input" value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} /></div>
              <div><label className="label" htmlFor="g-p">Phone</label><input id="g-p" className="input" inputMode="tel" placeholder="+234 803 123 4567" value={g.phone} onChange={(e) => setG({ ...g, phone: e.target.value })} /></div>
              <div><label className="label" htmlFor="g-e">Email</label><input id="g-e" type="email" className="input" value={g.email} onChange={(e) => setG({ ...g, email: e.target.value })} /></div>
              <p className="text-xs text-ink-muted sm:col-span-2">Do not enter card or ID numbers. The demo never asks for them.</p>
            </div>
          </div>
          <aside className="lg:col-span-2">
            <div className="card sticky top-32">
              <h3 className="mb-2 font-bold text-brand">Price breakdown</h3>
              <Breakdown p={calcPrice(type.price, nights, addOns, promo)} />
              <p className="mt-3 text-xs text-ink-muted">{CANCELLATION_POLICY}</p>
              {err && <div className="mt-3"><Notice kind="error">{err}</Notice></div>}
              <button className="btn-primary mt-4 w-full" onClick={confirm}>Confirm booking</button>
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}

export function Confirmation() {
  const { ref } = useParams();
  const { bookings, payments } = useStore();
  const b = bookings.find((x) => x.ref === ref);
  if (!b) return <div><Title>Booking not found</Title><Link to="/manage" className="btn-primary">Find a booking</Link></div>;
  const p = bookingTotal(b);
  const paid = paidOf(payments, b.ref);
  return (
    <div className="mx-auto max-w-3xl">
      <Title>{b.status === 'cancelled' ? 'Booking cancelled' : 'Booking confirmed'}</Title>
      <div className="card grid gap-6 sm:grid-cols-3">
        <div className="space-y-1 sm:col-span-2">
          <p className="text-sm text-ink-muted">Booking reference</p>
          <p className="font-serif text-3xl font-bold text-brand">{b.ref}</p>
          <p><Badge status={b.status} /></p>
          <p className="pt-2">{typeOf(b.typeId).name}, room {ROOMS.find((r) => r.id === b.roomId)?.number} (placeholder number)</p>
          <p>{fmtDate(b.checkIn)} to {fmtDate(b.checkOut)} · {b.adults + b.children} guest(s)</p>
          <p>{b.guestName} · {b.phone}</p>
          <p className="text-sm text-ink-muted">A confirmation was "sent" to {b.email} (simulated).</p>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="rounded-xl bg-white p-3"><QRCodeSVG value={`BAQSOM-DEMO:${b.ref}`} size={128} /></div>
          <span className="text-xs text-ink-muted">Show at reception</span>
        </div>
      </div>
      <div className="card mt-4"><Breakdown p={p} /><p className="mt-2 text-sm">Paid so far: <b>{fmt(paid)}</b> · Balance: <b>{fmt(Math.max(0, p.total - paid))}</b></p></div>
      <div className="mt-4 flex flex-wrap gap-3">
        {b.status === 'confirmed' && p.total - paid > 0 && <Link to={`/pay/${b.ref}`} className="btn-gold">Pay now</Link>}
        <Link to={`/manage?ref=${b.ref}`} className="btn-outline">Modify or cancel</Link>
        <button className="btn-outline" onClick={() => window.print()}>Print</button>
      </div>
    </div>
  );
}


import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROOM_TYPES } from '../data';
import { addDays, fmt, todayISO } from '../lib';
import { Placeholder } from '../components/ui';
import { SETTINGS } from '../settings';
import { useTour } from '../tourState';

export function Home() {
  const nav = useNavigate();
  const [inD, setIn] = useState(addDays(todayISO(), 1));
  const [outD, setOut] = useState(addDays(todayISO(), 3));
  const [adults, setAdults] = useState(2);
  const startTour = useTour((s) => s.start);

  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark to-brand p-6 text-white sm:p-12">
        <p className="text-sm uppercase tracking-[0.3em] text-gold-soft">Ogijo, Ogun State</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold sm:text-5xl">Warm Nigerian hospitality, between Lagos and Sagamu</h1>
        <p className="mt-4 max-w-xl opacity-90">Baqsom Hotel is under construction on the Sagamu-Ikorodu Road. Try our booking demo and see how your stay will work.</p>
        <button className="btn-gold mt-6 !px-8 !py-4 text-lg" onClick={startTour}>▶ Start demo (guided tour)</button>
        <form
          className="mt-8 grid gap-3 rounded-2xl bg-surface p-4 text-ink sm:grid-cols-4"
          onSubmit={(e) => { e.preventDefault(); nav(`/book?in=${inD}&out=${outD}&adults=${adults}`); }}
        >
          <div><label className="label" htmlFor="h-in">Check-in</label><input id="h-in" type="date" className="input" min={todayISO()} value={inD} onChange={(e) => setIn(e.target.value)} required /></div>
          <div><label className="label" htmlFor="h-out">Check-out</label><input id="h-out" type="date" className="input" min={addDays(inD, 1)} value={outD} onChange={(e) => setOut(e.target.value)} required /></div>
          <div><label className="label" htmlFor="h-g">Adults</label>
            <select id="h-g" className="input" value={adults} onChange={(e) => setAdults(+e.target.value)}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></div>
          <button className="btn-gold self-end">Check availability</button>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-bold text-brand">Rooms and suites</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROOM_TYPES.map((t) => (
            <div key={t.id} className="card flex flex-col gap-3">
              <Placeholder label={`${t.name} photo`} hue={t.hue} className="h-32" />
              <h3 className="text-lg font-bold">{t.name}</h3>
              <p className="text-sm text-ink-muted">{t.blurb}</p>
              <p className="mt-auto font-semibold text-brand">From {fmt(t.price)} <span className="text-xs font-normal text-ink-muted">/ night</span></p>
              <Link to={`/book?type=${t.id}`} className="btn-outline">Book this room</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[['Restaurant and bar', '/restaurant', 'Jollof, suya, pepper soup and chilled Chapman.'],
          ['Event hall', '/events', 'Weddings, conferences and naming ceremonies for up to 250 guests.'],
          ['Welcome offer', '/offers', 'Use WELCOME10 for 10% off your first stay.']].map(([t, to, d]) => (
          <Link key={to} to={to} className="card hover:border-gold">
            <h3 className="text-lg font-bold text-brand">{t}</h3><p className="mt-1 text-sm text-ink-muted">{d}</p>
          </Link>
        ))}
      </section>
      <p className="text-center text-sm text-ink-muted">Questions? Call {SETTINGS.contactPhone} or <Link to="/contact" className="underline">send a message</Link>.</p>
    </div>
  );
}

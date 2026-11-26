import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AMENITIES, FAQ, MENU, OFFERS, ROOM_TYPES } from '../data';
import { fmt, validEmail, validPhone } from '../lib';
import { Notice, Placeholder, Title } from '../components/ui';
import { SETTINGS } from '../settings';
import { useStore } from '../store';

export function Rooms() {
  return (
    <div>
      <Title sub="Four room types across four floors. Rates are in Naira per night, before service charge and VAT.">Rooms and suites</Title>
      <div className="grid gap-5 md:grid-cols-2">
        {ROOM_TYPES.map((t) => (
          <article key={t.id} className="card flex flex-col gap-3">
            <Placeholder label={`${t.name} photo`} hue={t.hue} />
            <h2 className="text-xl font-bold">{t.name}</h2>
            <p className="text-sm text-ink-muted">{t.blurb} {t.size}, {t.beds}, sleeps {t.capacity}.</p>
            <ul className="flex flex-wrap gap-2">{t.features.map((f) => <li key={f} className="chip bg-brand-soft text-brand">{f}</li>)}</ul>
            <div className="mt-auto flex items-center justify-between">
              <p className="text-lg font-bold text-brand">{fmt(t.price)}<span className="text-xs font-normal text-ink-muted"> / night</span></p>
              <Link to={`/book?type=${t.id}`} className="btn-primary">Book</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function Amenities() {
  return (
    <div>
      <Title sub="Planned facilities. Final list will be confirmed when construction completes.">Amenities</Title>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AMENITIES.map(([t, d]) => <div key={t} className="card"><h3 className="font-bold text-brand">{t}</h3><p className="mt-1 text-sm text-ink-muted">{d}</p></div>)}
      </div>
    </div>
  );
}

export function Restaurant() {
  return (
    <div>
      <Title sub="Open daily from 7:00 AM to 11:00 PM. Sample menu and prices.">Restaurant and bar</Title>
      <div className="grid gap-6 md:grid-cols-2">
        <Placeholder label="Restaurant interior photo" className="h-64" hue="from-amber-800 to-emerald-800" />
        <div className="card">
          <ul className="divide-y divide-line">
            {MENU.map(([n, p]) => <li key={n} className="flex justify-between py-2"><span>{n}</span><span className="font-semibold">{fmt(p)}</span></li>)}
          </ul>
          <Link to="/group?kind=Restaurant table" className="btn-primary mt-4 w-full">Reserve a table</Link>
        </div>
      </div>
    </div>
  );
}

export function Events() {
  return (
    <div>
      <Title sub="A column-free hall for up to 250 guests, with stage, sound system and backup power.">Event hall</Title>
      <div className="grid gap-6 md:grid-cols-2">
        <Placeholder label="Event hall photo" className="h-64" hue="from-yellow-700 to-emerald-900" />
        <div className="card space-y-3">
          <p>Hall hire from <b>{fmt(350000)}</b> per day. Catering, decor and guest rooms can be bundled.</p>
          <ul className="list-disc pl-5 text-sm text-ink-muted"><li>Weddings and receptions</li><li>Conferences and trainings</li><li>Naming and birthday ceremonies</li></ul>
          <Link to="/group?kind=Event hall" className="btn-primary w-full">Send an event enquiry</Link>
        </div>
      </div>
    </div>
  );
}

export function Gallery() {
  const [sel, setSel] = useState<string | null>(null);
  const items = ['Front entrance', 'Reception lobby', 'Standard Room', 'Deluxe Room', 'Executive Suite', 'Presidential Suite', 'Restaurant', 'Event hall', 'Courtyard'];
  return (
    <div>
      <Title sub="Photos will be added after construction. Tap a tile to enlarge.">Gallery</Title>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {items.map((i, n) => (
          <button key={i} onClick={() => setSel(i)} className="text-left">
            <Placeholder label={`${i} photo`} className="h-36 sm:h-44" hue={ROOM_TYPES[n % 4].hue} />
          </button>
        ))}
      </div>
      {sel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSel(null)} role="dialog" aria-label={sel}>
          <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <Placeholder label={`${sel} photo`} className="h-72 sm:h-96" />
            <button className="btn-gold mt-3 w-full" onClick={() => setSel(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Offers() {
  return (
    <div>
      <Title sub="Sample offers for the demo.">Offers</Title>
      <div className="grid gap-4 sm:grid-cols-2">
        {OFFERS.map((o) => (
          <div key={o.title} className="card flex flex-col gap-2">
            <h2 className="text-xl font-bold text-brand">{o.title}</h2>
            <p className="text-sm text-ink-muted">{o.text}</p>
            {o.code && <p className="text-sm">Code: <b className="rounded bg-gold-soft px-2 py-1">{o.code}</b></p>}
            <Link to={o.code ? `/book?promo=${o.code}` : '/group'} className="btn-outline mt-auto">{o.code ? 'Book with this code' : 'Enquire'}</Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Faq() {
  return (
    <div>
      <Title>Frequently asked questions</Title>
      <div className="space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-ink-muted">{a}</p></details>
        ))}
      </div>
    </div>
  );
}

export function Directions() {
  return (
    <div>
      <Title sub={SETTINGS.address}>Map and directions</Title>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-3">
          <Placeholder label="Map preview" className="h-48" hue="from-slate-600 to-emerald-700" />
          <a className="btn-primary w-full" target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/search?query=Ogijo%2C%20Ogun%20State%2C%20Nigeria">Open in OpenStreetMap</a>
          <p className="text-xs text-ink-muted">The exact pin will be confirmed when construction completes.</p>
        </div>
        <div className="card space-y-2 text-sm">
          <h2 className="text-lg font-bold text-brand">How to find us</h2>
          <p><b>From Lagos (Ikorodu):</b> take the Ikorodu-Sagamu road towards Ogijo. We are on the left side, opposite the sawmill at Lagunse.</p>
          <p><b>From Sagamu:</b> drive towards Ikorodu on the Sagamu-Ikorodu Road. Pass Ogijo market and look for the sawmill on the right. We are opposite.</p>
          <p><b>From Lagos airport:</b> about 60 to 90 minutes by road. Book our airport pickup for ₦45,000.</p>
        </div>
      </div>
    </div>
  );
}

export function Privacy() {
  return (
    <div className="max-w-3xl space-y-4">
      <Title>Privacy</Title>
      <p>Baqsom Hotel respects your privacy and follows the <b>Nigeria Data Protection Act 2023</b> (NDPA).</p>
      {[
        ['What we collect', 'Name, phone, email, stay dates and payment status, only to handle your booking. This demo never asks for real card or ID details.'],
        ['Why', 'To confirm your reservation, contact you about your stay and issue receipts (lawful basis: performance of a contract).'],
        ['Where it is kept', 'In this demo, only in your own browser. Use "Reset demo" to erase it.'],
        ['Your rights', 'You may ask to access, correct or delete your data, object to processing, or complain to the Nigeria Data Protection Commission.'],
        ['Contact', `${SETTINGS.contactEmail}, ${SETTINGS.contactPhone}`],
      ].map(([h, t]) => <div key={h} className="card"><h2 className="font-bold text-brand">{h}</h2><p className="mt-1 text-sm">{t}</p></div>)}
    </div>
  );
}

function EnquiryForm({ kinds, title, sub }: { kinds: string[]; title: string; sub: string }) {
  const [sp] = useSearchParams();
  const addEnquiry = useStore((s) => s.addEnquiry);
  const [f, setF] = useState({ kind: sp.get('kind') && kinds.includes(sp.get('kind')!) ? sp.get('kind')! : kinds[0], name: '', phone: '', email: '', date: '', guests: 10, message: '' });
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const set = (k: string, v: string | number) => setF({ ...f, [k]: v });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Please enter your name.');
    if (!validPhone(f.phone)) return setErr('Enter a Nigerian phone number, e.g. 0803 123 4567.');
    if (!validEmail(f.email)) return setErr('Enter a valid email address.');
    addEnquiry({ ...f, phone: f.phone.replace(/[\s-]/g, '') });
    setErr(''); setDone(true);
  };
  if (done) return <div className="space-y-4"><Title>Thank you</Title><Notice kind="ok">Your enquiry was received. We will call you within one working day (demo message, nothing is sent).</Notice><Link to="/" className="btn-primary">Back to home</Link></div>;
  return (
    <div className="max-w-2xl">
      <Title sub={sub}>{title}</Title>
      <form onSubmit={submit} className="card grid gap-4 sm:grid-cols-2">
        {kinds.length > 1 && <div className="sm:col-span-2"><label className="label" htmlFor="q-k">Type</label><select id="q-k" className="input" value={f.kind} onChange={(e) => set('kind', e.target.value)}>{kinds.map((k) => <option key={k}>{k}</option>)}</select></div>}
        <div><label className="label" htmlFor="q-n">Full name</label><input id="q-n" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label className="label" htmlFor="q-p">Phone</label><input id="q-p" className="input" inputMode="tel" placeholder="0803 123 4567" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
        <div><label className="label" htmlFor="q-e">Email</label><input id="q-e" className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div><label className="label" htmlFor="q-d">Preferred date</label><input id="q-d" className="input" type="date" value={f.date} onChange={(e) => set('date', e.target.value)} /></div>
        <div><label className="label" htmlFor="q-g">Number of guests</label><input id="q-g" className="input" type="number" min={1} value={f.guests} onChange={(e) => set('guests', Math.max(1, +e.target.value))} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="q-m">Message</label><textarea id="q-m" className="input" rows={3} value={f.message} onChange={(e) => set('message', e.target.value)} /></div>
        {err && <div className="sm:col-span-2"><Notice kind="error">{err}</Notice></div>}
        <button className="btn-primary sm:col-span-2">Send enquiry</button>
      </form>
    </div>
  );
}

export const Group = () => <EnquiryForm kinds={['Group booking', 'Event hall', 'Restaurant table', 'Corporate rates']} title="Group and event enquiries" sub="Tell us what you need and our team will send a quote." />;
export const Contact = () => <EnquiryForm kinds={['General question']} title="Contact us" sub={`${SETTINGS.contactPhone} · ${SETTINGS.contactEmail}`} />;

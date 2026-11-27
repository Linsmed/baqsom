import { useState } from 'react';
import { ROOM_TYPES } from '../../data';
import { fmt, fmtTime } from '../../lib';
import { stayTotal } from '../../ops';
import { pointsOf, tierOf, TIER_COLOR } from '../../p3';
import { useStore } from '../../store';
import { Title } from '../../components/ui';
import { Stat, Table, useNote } from '../../components/bits';

export function Handovers() {
  const s = useStore();
  return (
    <div>
      <Title sub="Website chat guests who asked to talk to a person.">Concierge handovers</Title>
      {s.handovers.length === 0 ? <p className="card text-sm">No handovers yet. Open the chat bubble (bottom right), ask something and choose "Talk to a staff member".</p> : (
        <Table head={['Time', 'Guest', 'Question', 'Status', '']}>{s.handovers.map((h) => (
          <tr key={h.id}><td className="td">{fmtTime(h.at)}</td><td className="td">{h.guest}</td><td className="td">{h.question}</td><td className="td">{h.status}</td>
            <td className="td">{h.status === 'open' && <button className="underline" onClick={() => s.resolveHandover(h.id)}>Mark answered</button>}</td></tr>
        ))}</Table>
      )}
    </div>
  );
}

export function Pricing() {
  const s = useStore();
  return (
    <div>
      <Title sub="Suggested from demand. Approving changes the room rate guests see when booking.">Price suggestions</Title>
      <Table head={['Room type', 'Why', 'Current rate', 'Suggested', '']}>{s.suggestions.map((g) => {
        const cur = ROOM_TYPES.find((t) => t.id === g.typeId)!;
        return (
          <tr key={g.id}><td className="td">{cur.name}</td><td className="td">{g.reason}</td><td className="td">{fmt(cur.price)}</td><td className="td font-bold">{fmt(g.to)}</td>
            <td className="td">{g.status === 'approved' ? <span className="chip bg-green-100 text-green-800">Approved</span> : <button className="btn-primary !min-h-0 !py-1" onClick={() => s.approveSuggestion(g.id)}>Approve</button>}</td></tr>
        );
      })}</Table>
    </div>
  );
}

export function Channels() {
  const s = useStore();
  const live = s.bookings.filter((b) => b.status === 'confirmed');
  const rows = ['Website', 'Walk-in', 'Travel agent', 'Phone', 'Corporate'].map((k) => {
    const bs = live.filter((b) => b.source === k);
    return [k, bs.length, bs.reduce((x, b) => x + stayTotal(b).total, 0)] as const;
  });
  const total = rows.reduce((x, r) => x + r[2], 0) || 1;
  return (
    <div>
      <Title sub="Where bookings come from, using the source field on each booking.">Booking channels</Title>
      <Table head={['Channel', 'Bookings', 'Revenue', 'Share']}>{rows.map((r) => (
        <tr key={r[0]}><td className="td">{r[0]}</td><td className="td">{r[1]}</td><td className="td">{fmt(r[2])}</td>
          <td className="td"><div className="h-3 w-40 rounded bg-brand-soft"><div className="h-3 rounded bg-gold" style={{ width: `${(r[2] / total) * 100}%` }} /></div></td></tr>
      ))}</Table>
    </div>
  );
}

export function Marketing() {
  const s = useStore();
  const note = useNote();
  const [f, setF] = useState({ name: '', audience: 'All guests', message: '' });
  return (
    <div className="space-y-4">
      <Title sub="Create a campaign, pick who gets it, send. Messages land in the message log.">Marketing campaigns</Title>
      {note.node}
      <form className="card grid gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); if (!f.name || !f.message) return note.say('Enter a name and a message.'); s.addCampaign(f.name, f.audience, f.message); setF({ name: '', audience: f.audience, message: '' }); note.say('Campaign created. Press Send.'); }}>
        <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="ca">Audience</label><select id="ca" className="input" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>{['All guests', 'In-house guests', 'Past guests', 'Gold members'].map((a) => <option key={a}>{a}</option>)}</select></div>
        <div className="sm:col-span-3"><label className="label" htmlFor="cm">Message</label><textarea id="cm" className="input" rows={2} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div>
        <button className="btn-primary">Create campaign</button>
      </form>
      <Table head={['Campaign', 'Audience', 'Message', 'Sent', '']}>{s.campaigns.map((c) => (
        <tr key={c.id}><td className="td">{c.name}</td><td className="td">{c.audience}</td><td className="td">{c.message}</td><td className="td">{c.sent}</td>
          <td className="td"><button className="underline" onClick={() => note.say(`Sent to ${s.sendCampaign(c.id)} guests. See the message log.`)}>Send</button></td></tr>
      ))}</Table>
    </div>
  );
}

export function Reviews() {
  const s = useStore();
  const rated = s.feedback;
  const avg = rated.length ? rated.reduce((x, f) => x + f.rating, 0) / rated.length : 0;
  return (
    <div className="space-y-4">
      <Title sub="From guest ratings and complaints.">Review summary</Title>
      <div className="grid gap-4 sm:grid-cols-3"><Stat l="Average rating" v={`${avg.toFixed(1)} / 5`} /><Stat l="Reviews" v={String(rated.length)} /><Stat l="Open complaints" v={String(rated.filter((f) => f.status === 'open').length)} /></div>
      <div className="card divide-y divide-line">{rated.slice(0, 8).map((f) => (
        <p key={f.id} className="py-2 text-sm"><span className="text-gold">{'★'.repeat(f.rating)}</span><span className="text-line">{'★'.repeat(5 - f.rating)}</span> · {f.guest} (room {f.room}) · {fmtTime(f.at)}<br />{f.comment}</p>
      ))}</div>
    </div>
  );
}

export function LoyaltyCard({ phone }: { phone: string }) {
  const s = useStore();
  const p = pointsOf(s, phone), tier = tierOf(p);
  return <p className="text-sm">Loyalty: <b>{p} points</b> <span className={`chip ${TIER_COLOR[tier]}`}>{tier}</span> <span className="text-ink-muted">(1 point per ₦1,000 spent, added at checkout)</span></p>;
}

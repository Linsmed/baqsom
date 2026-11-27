import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { ctlOf, SCENES, watts } from '../p3';
import { roomLabel, roomNo } from '../ops';
import { ROOMS } from '../data';
import { Notice, Title } from '../components/ui';
import { Pill, Table, useNote } from '../components/bits';

export function useTick(ms = 2000) {
  const [t, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), ms); return () => clearInterval(i); }, [ms]);
  return t;
}
export const live = (w: number, t: number, seed = 0) => (w ? Math.max(0, Math.round(w + (((t * 7 + seed * 13) % 11) - 5) * (w / 100))) : 0);

const Tgl = ({ on, label, fn }: { on: boolean; label: string; fn: () => void }) => (
  <button aria-pressed={on} onClick={fn} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${on ? 'border-brand bg-brand text-white dark:text-cream' : 'border-line bg-surface'}`}>{label}: {on ? 'On' : 'Off'}</button>
);

export function MyRoom() {
  const s = useStore();
  const note = useNote();
  const t = useTick();
  const b = s.bookings.find((x) => x.ref === s.stayRef);
  if (!b || b.stage !== 'in') return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title sub="The smart room panel unlocks once you are checked in.">My room</Title>
      <Notice kind="info">Open <Link to="/stay" className="underline">My stay</Link> and check in first. For a quick look, use a sample in-house guest below.</Notice>
      <div className="flex flex-wrap gap-2">{s.bookings.filter((x) => x.stage === 'in').map((x) => <button key={x.ref} className="btn-outline" onClick={() => s.setStayRef(x.ref)}>Room {roomNo(x.roomId)} · {x.guestName}</button>)}</div>
    </div>
  );
  const id = b.roomId;
  const c = ctlOf(s.rooms, id);
  const w = live(watts(c), t, +roomNo(id));
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Title sub={`${b.guestName}. Everything here is simulated.`}>My room · {roomNo(id)}</Title>
      {note.node}
      {c.eco && <Notice kind="ok">Energy saving is on: the room is marked empty, so lights are off and the AC is in eco mode.</Notice>}
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm text-ink-muted">Live energy use</p><p className="font-serif text-3xl font-bold text-brand">{(w / 1000).toFixed(2)} kW</p></div>
        <div className="flex flex-wrap gap-2">{Object.keys(SCENES).map((n) => <button key={n} className={c.scene === n ? 'btn-primary' : 'btn-outline'} onClick={() => s.applyScene(id, n)}>{n} scene</button>)}</div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card space-y-3"><h2 className="font-bold text-brand">Lights</h2>
          <Tgl on={c.lights} label="Lights" fn={() => s.setCtl(id, { lights: !c.lights })} />
          <label className="block text-sm">Dimmer {c.dim}%<input type="range" min={10} max={100} value={c.dim} disabled={!c.lights} onChange={(e) => s.setCtl(id, { dim: +e.target.value })} className="w-full" /></label></div>
        <div className="card space-y-3"><h2 className="font-bold text-brand">Air conditioning</h2>
          <Tgl on={c.ac} label="AC" fn={() => s.setCtl(id, { ac: !c.ac })} />
          <div className="flex items-center gap-3"><button className="btn-outline !px-4" disabled={!c.ac || c.temp <= 16} onClick={() => s.setCtl(id, { temp: c.temp - 1 })} aria-label="Cooler">−</button><b className="text-2xl">{c.temp}°C</b><button className="btn-outline !px-4" disabled={!c.ac || c.temp >= 30} onClick={() => s.setCtl(id, { temp: c.temp + 1 })} aria-label="Warmer">+</button>{c.eco && <span className="chip bg-green-100 text-green-800">eco</span>}</div></div>
        <div className="card space-y-3"><h2 className="font-bold text-brand">Curtains and TV</h2>
          <Tgl on={c.curtains === 'open'} label="Curtains open" fn={() => s.setCtl(id, { curtains: c.curtains === 'open' ? 'closed' : 'open' })} />
          <Tgl on={c.tv} label="TV" fn={() => s.setCtl(id, { tv: !c.tv })} /></div>
        <div className="card space-y-3"><h2 className="font-bold text-brand">Service</h2>
          <Tgl on={c.dnd} label="Do Not Disturb" fn={() => s.setCtl(id, { dnd: !c.dnd })} />
          <button className="btn-outline" onClick={() => note.show(s.makeUpRoom(b.ref), 'Make up room request sent to housekeeping.')}>Make up room</button></div>
      </div>
      <div className="card"><Tgl on={c.empty} label="Simulate guest left room" fn={() => s.toggleEmpty(id)} /><p className="mt-2 text-xs text-ink-muted">Demo switch: marks the room empty so lights and AC drop to eco automatically. Switch it off to restore your settings.</p></div>
    </div>
  );
}

export function SmartRooms() {
  const s = useStore();
  const t = useTick();
  let total = 0;
  const rows = ROOMS.map((r) => {
    const c = ctlOf(s.rooms, r.id); const lab = roomLabel(r.id, s.bookings, s.roomState[r.id]);
    const w = lab === 'occupied' ? live(watts(c), t, +r.number) : 60; total += w;
    return (
      <tr key={r.id}><td className="td font-semibold">{r.number}</td><td className="td"><Pill s={lab} /></td>
        <td className="td">{c.lights ? `On ${c.dim}%` : 'Off'}</td><td className="td">{c.ac ? `${c.temp}°C${c.eco ? ' eco' : ''}` : 'Off'}</td>
        <td className="td">{c.curtains}</td><td className="td">{c.dnd ? 'DND' : '-'}</td><td className="td">{c.scene || '-'}</td>
        <td className="td">{(w / 1000).toFixed(2)} kW</td>
        <td className="td">{lab === 'occupied' ? <button className="underline" onClick={() => s.toggleEmpty(r.id)}>{c.empty ? 'Mark occupied' : 'Mark empty'}</button> : '-'}</td></tr>
    );
  });
  return (
    <div>
      <Title sub="Room states. Empty rooms drop lights and AC to eco automatically.">Smart rooms</Title>
      <p className="mb-3 text-sm">Total rooms power now: <b>{(total / 1000).toFixed(1)} kW</b></p>
      <Table head={['Room', 'Status', 'Lights', 'AC', 'Curtains', 'DND', 'Scene', 'Power', 'Occupancy']}>{rows}</Table>
    </div>
  );
}

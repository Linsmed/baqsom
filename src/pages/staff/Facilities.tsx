import { useEffect, useState } from 'react';
import { fmt, fmtTime } from '../../lib';
import { useStore } from '../../store';
import { Notice, Placeholder, Title } from '../../components/ui';
import { H2, Stat, Table } from '../../components/bits';

const drift = (v: number, step: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v + (Math.random() - 0.5) * step));
const DIESEL_L = 5000, LITRE = 1250;

export function Facilities() {
  const s = useStore();
  const [v, setV] = useState({ grid: true, solar: 18.4, batt: 76, diesel: 34, water: 62, pump: false, floors: [14, 18, 11, 9] });
  const [dur, setDur] = useState('24 hours');
  useEffect(() => {
    const i = setInterval(() => setV((p) => {
      const water = p.pump ? p.water + 1.4 : p.water - 0.5;
      return {
        ...p, solar: drift(p.solar, 1.2, 4, 28), batt: drift(p.batt + (p.grid ? 0.1 : -0.3), 1, 20, 100),
        diesel: Math.max(5, p.diesel - (p.grid ? 0.01 : 0.15)), water, pump: water < 35 ? true : water >= 85 ? false : p.pump,
        floors: p.floors.map((f) => drift(f, 1.5, 4, 26)),
      };
    }), 2000);
    return () => clearInterval(i);
  }, []);
  const litresDay = v.grid ? 60 : 190;
  const low = v.diesel < 25;
  const card = (t: string, st: string, d: string, ok = true) => (
    <div className="card"><p className="text-sm text-ink-muted">{t}</p><p className={`mt-1 text-xl font-bold ${ok ? 'text-brand' : 'text-red-700'}`}>{st}</p><p className="text-sm">{d}</p></div>
  );
  const bar = (pct: number, color = 'bg-brand') => <div className="h-3 w-full rounded bg-brand-soft"><div className={`h-3 rounded ${color}`} style={{ width: `${Math.round(pct)}%` }} /></div>;
  const max = 30;
  return (
    <div className="space-y-4">
      <Title sub="Simulated readings that drift every 2 seconds.">Power, security and facilities</Title>
      {low && <Notice kind="error">Low fuel alert: diesel tank is at {v.diesel.toFixed(0)}%. Order diesel from the supplier.</Notice>}
      <div className="grid gap-4 sm:grid-cols-4">
        {card('Grid (PHCN / Ikeja Electric)', v.grid ? 'Online' : 'Outage', v.grid ? '228 V, stable' : 'Running on inverter and generator', v.grid)}
        {card('Solar', `${v.solar.toFixed(1)} kW`, 'Rooftop array, daytime output')}
        {card('Inverter and batteries', `${v.batt.toFixed(0)}%`, v.grid ? 'Charging' : 'Discharging', v.batt > 30)}
        {card('Generator', v.grid ? 'Standby' : 'Running', v.grid ? 'Auto-start ready' : 'Auto-started 12 seconds after outage', true)}
      </div>
      <button className="btn-outline" onClick={() => setV({ ...v, grid: !v.grid })}>{v.grid ? 'Simulate grid outage' : 'Restore grid'}</button>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-2"><h3 className="font-bold text-brand">Diesel tank ({DIESEL_L.toLocaleString()} L)</h3>{bar(v.diesel, low ? 'bg-red-600' : 'bg-brand')}
          <p className="text-sm">{v.diesel.toFixed(0)}% · about {Math.round((v.diesel / 100) * DIESEL_L).toLocaleString()} litres left</p>
          <p className="text-sm">Use today: {litresDay} L · cost per day <b>{fmt(litresDay * LITRE)}</b> (at {fmt(LITRE)} a litre)</p></div>
        <div className="card space-y-2"><h3 className="font-bold text-brand">Water tank</h3>{bar(v.water, 'bg-blue-600')}
          <p className="text-sm">{v.water.toFixed(0)}% · pump <b>{v.pump ? 'running (filling)' : 'off'}</b></p></div>
      </div>
      <div className="card space-y-2"><h3 className="font-bold text-brand">Energy use per floor (kW)</h3>
        <div className="flex h-40 items-end gap-6">{v.floors.map((f, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1"><span className="text-xs">{f.toFixed(1)}</span><div className="w-full max-w-[60px] rounded-t bg-brand" style={{ height: `${(f / max) * 100}%` }} /><span className="text-xs">Floor {i + 1}</span></div>
        ))}</div></div>

      <H2>Smart door access log</H2>
      <Table head={['Time', 'Who', 'Door', 'Result']}>{s.doorLog.map((d) => (
        <tr key={d.id}><td className="td">{fmtTime(d.at)}</td><td className="td">{d.who}</td><td className="td">{d.door}</td><td className="td">{d.ok ? 'Opened' : <b className="text-red-700">Denied</b>}</td></tr>
      ))}</Table>

      <H2>CCTV</H2>
      <div className="grid gap-3 sm:grid-cols-3">{['Main gate', 'Lobby', 'Parking', 'Restaurant', 'Corridor floor 2', 'Generator house'].map((c) => <Placeholder key={c} label={`CCTV: ${c} (live feed goes here)`} hue="from-slate-800 to-slate-600" className="h-28" />)}</div>

      <H2>Fire and emergency alerts</H2>
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-3"><p className="text-sm">Smoke detectors: 24 online · Fire panel: normal · Sprinklers: ready</p>
          <button className="btn-gold" onClick={() => s.triggerAlert('Fire', 'TEST ALERT: smoke detected in floor 2 corridor (this is a drill)')}>Trigger test alert</button></div>
        {s.alerts.length === 0 ? <p className="text-sm text-ink-muted">No alerts.</p> : s.alerts.map((a) => (
          <div key={a.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm ${a.ack ? 'border-line' : 'border-red-300 bg-red-50 text-red-800'}`}>
            <span><b>{a.kind}</b>: {a.text} · {fmtTime(a.at)}</span>{a.ack ? <span>Acknowledged</span> : <button className="btn-outline !min-h-0 !py-1" onClick={() => s.ackAlert(a.id)}>Acknowledge</button>}</div>
        ))}
      </div>

      <H2>Wi-Fi vouchers</H2>
      <div className="card flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="wd">Duration</label><select id="wd" className="input" value={dur} onChange={(e) => setDur(e.target.value)}>{['1 hour', '24 hours', '3 days'].map((d) => <option key={d}>{d}</option>)}</select></div>
        <button className="btn-primary" onClick={() => s.addVoucher(dur)}>Create voucher</button>
      </div>
      <Table head={['Code', 'Duration', 'Created', 'Status']}>{s.vouchers.map((w) => <tr key={w.code}><td className="td font-mono font-bold">{w.code}</td><td className="td">{w.duration}</td><td className="td">{fmtTime(w.at)}</td><td className="td">{w.used ? 'In use' : 'Unused'}</td></tr>)}</Table>
      <Stat l="Vouchers created" v={String(s.vouchers.length)} />
    </div>
  );
}

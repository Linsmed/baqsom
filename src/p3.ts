// Phase 3: smart room, facilities, extras. Simple simulated state + actions (demo only).
import { ROOM_TYPES } from './data';
import { addDays, todayISO, type Booking } from './lib';
import { stayTotal } from './ops';

const uid = (p: string) => p + Math.random().toString(36).slice(2, 7).toUpperCase();
const now = () => new Date().toISOString();

export type Ctl = {
  lights: boolean; dim: number; ac: boolean; temp: number; curtains: 'open' | 'closed'; tv: boolean; dnd: boolean;
  scene: string; empty: boolean; eco: boolean; prev?: { lights: boolean; dim: number; ac: boolean; temp: number; tv: boolean };
};
export const DEF_CTL: Ctl = { lights: true, dim: 80, ac: true, temp: 24, curtains: 'open', tv: false, dnd: false, scene: '', empty: false, eco: false };
export const ctlOf = (m: Record<string, Ctl>, id: string): Ctl => ({ ...DEF_CTL, ...m[id] });
export const watts = (c: Ctl) => (c.lights ? Math.round(10 + c.dim * 0.7) : 0) + (c.ac ? (c.eco ? 380 : 1250 - (c.temp - 16) * 55) : 0) + (c.tv ? 110 : 0);

export const SCENES: Record<string, Partial<Ctl>> = {
  Welcome: { lights: true, dim: 90, ac: true, temp: 23, curtains: 'open', tv: false, dnd: false, eco: false, empty: false },
  Sleep: { lights: false, dim: 10, ac: true, temp: 25, curtains: 'closed', tv: false, dnd: true, eco: false },
  Away: { lights: false, ac: true, temp: 26, curtains: 'closed', tv: false, dnd: false, eco: true },
};

export type Alert = { id: string; kind: string; text: string; at: string; ack: boolean };
export type Door = { id: string; who: string; door: string; at: string; ok: boolean };
export type Voucher = { code: string; duration: string; at: string; used: boolean };
export type Handover = { id: string; guest: string; question: string; at: string; status: 'open' | 'done' };
export type Suggestion = { id: string; typeId: string; reason: string; to: number; status: 'pending' | 'approved' };
export type Campaign = { id: string; name: string; audience: string; message: string; at: string; sent: number };

const BASE: Record<string, number> = Object.fromEntries(ROOM_TYPES.map((t) => [t.id, t.price]));
export const applyRates = (r: Record<string, number>) => ROOM_TYPES.forEach((t) => { t.price = r[t.id] ?? BASE[t.id]; });
const r500 = (n: number) => Math.round(n / 500) * 500;

export const pointsOf = (s: { bookings: Booking[]; loyaltyBase: Record<string, number> }, phone: string) =>
  (s.loyaltyBase[phone] ?? 0) + s.bookings.filter((b) => b.phone === phone && b.stage === 'out').reduce((x, b) => x + Math.floor(stayTotal(b).total / 1000), 0);
export const tierOf = (p: number) => (p >= 500 ? 'Gold' : p >= 200 ? 'Silver' : 'Bronze');
export const TIER_COLOR: Record<string, string> = { Gold: 'bg-yellow-200 text-yellow-900', Silver: 'bg-gray-200 text-gray-800', Bronze: 'bg-orange-200 text-orange-900' };

export function seed3() {
  const t = todayISO();
  const iso = (h: number, m = 0, d = 0) => new Date(`${addDays(t, d)}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+01:00`).toISOString();
  const door = (who: string, d: string, h: number, m: number, ok = true): Door => ({ id: uid('D-'), who, door: d, at: iso(h, m), ok });
  return {
    authed: false,
    rooms: {} as Record<string, Ctl>,
    rates: {} as Record<string, number>,
    alerts: [] as Alert[],
    doorLog: [
      door('Chinedu Okafor (guest)', 'Room 101', 13, 5), door('Mary Udoh (housekeeping)', 'Room 102', 11, 10), door('Aisha Bello (guest)', 'Room 201', 12, 30),
      door('Unknown card', 'Server room', 10, 42, false), door('Tope Badmus (technician)', 'Generator house', 9, 15), door('Chidinma Eze (reception)', 'Back office', 8, 2),
      door('Blessing Okoro (guest)', 'Room 203', 7, 48), door('Kemi Balogun (guest)', 'Room 302', 7, 20),
    ] as Door[],
    vouchers: [
      { code: 'BQS-4K9P', duration: '24 hours', at: iso(9, 0), used: true }, { code: 'BQS-7M2X', duration: '1 hour', at: iso(10, 30), used: false },
    ] as Voucher[],
    handovers: [] as Handover[],
    suggestions: [
      { id: 'sg1', typeId: 'std', reason: 'Weekend demand: 83% of Standard rooms are booked in the next 7 days.', to: r500(BASE.std * 1.1), status: 'pending' },
      { id: 'sg2', typeId: 'dlx', reason: 'A corporate group (Sagamu Logistics) is asking for 6 rooms next week.', to: r500(BASE.dlx * 1.08), status: 'pending' },
      { id: 'sg3', typeId: 'exe', reason: 'Low demand: only 1 of 2 suites booked mid-week. Lower the rate to attract families.', to: r500(BASE.exe * 0.95), status: 'pending' },
      { id: 'sg4', typeId: 'pres', reason: 'Wedding at a nearby venue on Saturday. Few luxury rooms in Ogijo.', to: r500(BASE.pres * 1.12), status: 'pending' },
    ] as Suggestion[],
    campaigns: [{ id: 'cp1', name: 'Welcome back weekend', audience: 'Past guests', message: 'Enjoy 10% off with code WELCOME10 this weekend at Baqsom Hotel.', at: iso(9, 0, -3), sent: 2 }] as Campaign[],
    loyaltyBase: { '+2348031234567': 480, '+2348062345678': 150, '+2348108901234': 210, '+2348037771234': 60 } as Record<string, number>,
    offline: { sim: false, real: false, queue: [] as string[], syncedAt: 0, syncedN: 0 },
  };
}

type A = any; // demo: loose typing keeps this file short
export function actions3(set: (p: A) => void, get: () => A) {
  const q = (label: string) => { const o = get().offline; if (o.sim || o.real) set({ offline: { ...o, queue: [...o.queue, label] } }); };
  const msg = (to: string, body: string) => ({ id: uid('MSG-'), channel: 'SMS', to, kind: 'campaign', body, at: now() });
  const setOff = (patch: A) => {
    const o = get().offline; const n = { ...o, ...patch };
    const wasOff = o.sim || o.real, isOff = n.sim || n.real;
    if (wasOff && !isOff) set({ offline: { ...n, queue: [], syncedAt: Date.now(), syncedN: o.queue.length } }); else set({ offline: n });
  };
  const upCtl = (id: string, patch: Partial<Ctl>) => set({ rooms: { ...get().rooms, [id]: { ...ctlOf(get().rooms, id), ...patch } } });
  return {
    login: (role: string) => set({ role, authed: true }),
    logout: () => set({ role: 'guest', authed: false }),
    setCtl: (id: string, patch: Partial<Ctl>) => { upCtl(id, { ...patch, scene: '' }); q(`Room ${id.slice(1)} setting`); },
    applyScene: (id: string, name: string) => { upCtl(id, { ...SCENES[name], scene: name }); q(`Room ${id.slice(1)} scene ${name}`); },
    toggleEmpty: (id: string) => {
      const c = ctlOf(get().rooms, id);
      if (!c.empty) upCtl(id, { empty: true, eco: true, prev: { lights: c.lights, dim: c.dim, ac: c.ac, temp: c.temp, tv: c.tv }, lights: false, tv: false, ac: true, temp: 26 });
      else upCtl(id, { empty: false, eco: false, ...(c.prev ?? {}), prev: undefined });
      q(`Room ${id.slice(1)} occupancy`);
    },
    makeUpRoom: (ref: string) => { const r = get().request(ref, 'Make up room (from room panel)'); q('Make up room'); return r; },
    triggerAlert: (kind: string, text: string) => set({ alerts: [{ id: uid('AL-'), kind, text, at: now(), ack: false }, ...get().alerts] }),
    ackAlert: (id: string) => set({ alerts: get().alerts.map((a: Alert) => (a.id === id ? { ...a, ack: true } : a)) }),
    addVoucher: (duration: string) => set({ vouchers: [{ code: 'BQS-' + Math.random().toString(36).slice(2, 6).toUpperCase(), duration, at: now(), used: false }, ...get().vouchers] }),
    addHandover: (guest: string, question: string) => { set({ handovers: [{ id: uid('HO-'), guest, question, at: now(), status: 'open' }, ...get().handovers] }); q('Concierge handover'); },
    resolveHandover: (id: string) => set({ handovers: get().handovers.map((h: Handover) => (h.id === id ? { ...h, status: 'done' } : h)) }),
    approveSuggestion: (id: string) => {
      const s = get(); const sg = s.suggestions.find((x: Suggestion) => x.id === id);
      if (!sg) return;
      const rates = { ...s.rates, [sg.typeId]: sg.to };
      applyRates(rates);
      set({ rates, suggestions: s.suggestions.map((x: Suggestion) => (x.id === id ? { ...x, status: 'approved' } : x)), audit: [{ id: uid('AU-'), at: now(), who: 'Manager', action: 'Rate change', detail: `${sg.typeId} rate set to ${sg.to}` }, ...s.audit] });
      q('Rate approval');
    },
    addCampaign: (name: string, audience: string, message: string) => set({ campaigns: [{ id: uid('CP-'), name, audience, message, at: now(), sent: 0 }, ...get().campaigns] }),
    sendCampaign: (id: string) => {
      const s = get(); const c = s.campaigns.find((x: Campaign) => x.id === id);
      const t = todayISO();
      const pick = (b: Booking) => c.audience === 'In-house guests' ? b.stage === 'in' : c.audience === 'Past guests' ? b.stage === 'out' || b.checkOut < t : c.audience === 'Gold members' ? tierOf(pointsOf(s, b.phone)) === 'Gold' : true;
      const phones = [...new Set(s.bookings.filter(pick).map((b: Booking) => b.phone))] as string[];
      set({ messages: [...phones.map((p) => msg(p, `Baqsom Hotel: ${c.message}`)), ...s.messages], campaigns: s.campaigns.map((x: Campaign) => (x.id === id ? { ...x, sent: x.sent + phones.length, at: now() } : x)) });
      q('Campaign send');
      return phones.length;
    },
    setSim: (b: boolean) => setOff({ sim: b }),
    setReal: (b: boolean) => setOff({ real: b }),
  };
}

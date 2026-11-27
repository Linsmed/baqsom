import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ROOMS, typeOf } from './data';
import {
  addDays, fmt, freeRooms, isRoomFree, nightsBetween, paidOf, promoPct, refundFor, todayISO, validEmail, validPhone,
  type Booking, type Enquiry, type Payment,
} from './lib';
import { SETTINGS } from './settings';
import { actions3, applyRates, seed3 } from './p3';
import {
  folioOf, LAUNDRY_PRICE, maxExtend, roomNo, floorOf, seedOps, sellable, stayTotal,
  type Audit, type Charge, type Corp, type Feedback, type HkTask, type Msg, type Order, type OrderStatus, type RoomState, type Ticket,
} from './ops';

export type Role = 'guest' | 'receptionist' | 'housekeeping' | 'restaurant' | 'maintenance' | 'manager' | 'owner';
export const ROLES: Role[] = ['guest', 'receptionist', 'housekeeping', 'restaurant', 'maintenance', 'manager', 'owner'];

type Result<T = {}> = ({ ok: true } & T) | { ok: false; error: string };

export type NewBooking = {
  typeId: string; checkIn: string; checkOut: string; adults: number; children: number; addOns: string[];
  promo?: string; guestName: string; phone: string; email: string; source?: string; roomId?: string; rate?: number; corpId?: string;
};

const uid = (p: string) => p + Math.random().toString(36).slice(2, 8).toUpperCase();

function seed() {
  const t = todayISO();
  const mk = (ref: string, roomId: string, name: string, phone: string, a: number, b: number, adults: number, addOns: string[], source: string, promo?: string): Booking => ({
    ref, roomId, typeId: ROOMS.find((r) => r.id === roomId)!.typeId, guestName: name, phone, email: name.split(' ')[0].toLowerCase() + '@example.ng',
    checkIn: addDays(t, a), checkOut: addDays(t, b), adults, children: 0, addOns, promo, status: 'confirmed', source, createdAt: new Date().toISOString(),
  });
  const bookings = [
    mk('BQS-A1B2C3', 'r101', 'Chinedu Okafor', '+2348031234567', -1, 2, 1, ['breakfast'], 'Website'),
    mk('BQS-D4E5F6', 'r201', 'Aisha Bello', '+2348062345678', 0, 3, 2, ['breakfast', 'pickup'], 'Website'),
    mk('BQS-G7H8J2', 'r102', 'Tunde Adeyemi', '+2347013456789', 2, 5, 2, [], 'Travel agent'),
    mk('BQS-K3L4M5', 'r301', 'Ngozi Eze', '+2348054567890', 1, 4, 3, ['lateCheckout'], 'Website', 'WELCOME10'),
    mk('BQS-N6P7Q8', 'r401', 'Emeka Nwosu', '+2349025678901', 5, 8, 2, ['pickup', 'breakfast'], 'Phone'),
    mk('BQS-R9S2T3', 'r202', 'Funke Adebayo', '+2348096789012', 3, 6, 2, [], 'Travel agent'),
    mk('BQS-U4V5W6', 'r103', 'Ibrahim Musa', '+2347037890123', 7, 9, 1, ['breakfast'], 'Corporate'),
    mk('BQS-X7Y8Z2', 'r203', 'Blessing Okoro', '+2348108901234', -2, 0, 2, [], 'Website'),
  ];
  bookings.push(mk('BQS-Y3Z4A5', 'r302', 'Kemi Balogun', '+2348037771234', -1, 2, 2, [], 'Website'), mk('BQS-B6C7D8', 'r402', 'Olumide Fashola', '+2348028881234', -1, 3, 2, ['breakfast'], 'Corporate'));
  bookings.forEach((b) => {
    if (['BQS-A1B2C3', 'BQS-X7Y8Z2', 'BQS-Y3Z4A5', 'BQS-B6C7D8'].includes(b.ref)) { b.stage = 'in'; b.checkedInAt = new Date().toISOString(); }
    if (b.ref === 'BQS-U4V5W6') { b.corpId = 'c1'; b.rate = Math.round(typeOf(b.typeId).price * 0.85); }
    if (b.ref === 'BQS-B6C7D8') { b.corpId = 'c2'; b.rate = Math.round(typeOf(b.typeId).price * 0.9); }
  });
  const price = (b: Booking) => stayTotal(b).total;
  const payments: Payment[] = bookings.map((b, i) => {
    const total = price(b);
    const full = i % 2 === 0;
    return {
      id: 'PAY-' + b.ref.slice(4), ref: b.ref, method: ['Card', 'Bank transfer', 'USSD', 'Card'][i % 4],
      kind: full ? 'full' : 'deposit', amount: full ? total : Math.round((total * SETTINGS.depositPct) / 100),
      status: 'success', at: new Date().toISOString(), txn: 'TXN' + (100000 + i * 7311),
    } as Payment;
  });
  const enquiries: Enquiry[] = [
    { id: 'ENQ-1', kind: 'Event hall', name: 'Adaeze Obi', phone: '+2348034445566', email: 'adaeze@example.ng', date: addDays(t, 60), guests: 150, message: 'Wedding reception, need catering quote.', at: new Date().toISOString() },
  ];
  return { bookings, payments, enquiries, ...seedOps(bookings), ...seed3() };
}

type State = ReturnType<typeof seed> & {
  role: Role; theme: 'light' | 'dark'; consent: boolean;
  setRole: (r: Role) => void; toggleTheme: () => void; acceptConsent: () => void; reset: () => void;
  createBooking: (n: NewBooking) => Result<{ booking: Booking }>;
  modifyBooking: (ref: string, p: { checkIn: string; checkOut: string; adults: number; children: number }) => Result;
  cancelBooking: (ref: string) => Result<{ refund: number; kept: number }>;
  recordPayment: (p: Omit<Payment, 'id' | 'at' | 'txn'>) => Payment;
  addEnquiry: (e: Omit<Enquiry, 'id' | 'at'>) => void;
} & ReturnType<typeof actions> & ReturnType<typeof actions3>;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...seed(), role: 'guest', theme: 'light', consent: false,
      setRole: (role) => set({ role }),
      toggleTheme: () => {
        const theme = get().theme === 'dark' ? 'light' : 'dark';
        document.documentElement.classList.toggle('dark', theme === 'dark');
        set({ theme });
      },
      acceptConsent: () => set({ consent: true }),
      ...actions(set as Set, get),
      ...actions3(set as never, get as never),
      reset: () => {
        document.documentElement.classList.remove('dark');
        applyRates({});
        set({ ...seed(), role: 'guest', theme: 'light', consent: true });
      },
      createBooking: (n) => {
        const type = typeOf(n.typeId);
        const nights = nightsBetween(n.checkIn, n.checkOut);
        if (!type) return { ok: false, error: 'Please choose a room type.' };
        if (n.checkIn < todayISO()) return { ok: false, error: 'Check-in cannot be in the past.' };
        if (nights < 1 || nights > SETTINGS.maxNights) return { ok: false, error: `Stay must be 1 to ${SETTINGS.maxNights} nights.` };
        if (n.adults + n.children > type.capacity) return { ok: false, error: `${type.name} sleeps up to ${type.capacity} guests.` };
        if (!n.guestName.trim()) return { ok: false, error: 'Please enter your full name.' };
        if (!validPhone(n.phone)) return { ok: false, error: 'Enter a Nigerian phone number, e.g. +234 803 123 4567 or 0803 123 4567.' };
        if (!validEmail(n.email)) return { ok: false, error: 'Enter a valid email address.' };
        if (n.promo && promoPct(n.promo) === undefined) return { ok: false, error: 'Invalid promo code.' };
        const s = get();
        // Re-check availability against the latest store state right before saving.
        const pool = ROOMS.filter((r) => sellable(s.roomState[r.id], n.checkIn) && (!n.roomId || r.id === n.roomId));
        const room = freeRooms(pool, s.bookings, n.typeId, n.checkIn, n.checkOut)[0];
        if (!room) return { ok: false, error: 'Sorry, that room type was just booked for these dates. Please pick other dates or a different room.' };
        let ref = '';
        do ref = 'BQS-' + Math.random().toString(36).slice(2, 8).toUpperCase(); while (s.bookings.some((b) => b.ref === ref));
        const booking: Booking = {
          ref, roomId: room.id, typeId: n.typeId, guestName: n.guestName.trim(), phone: n.phone.replace(/[\s-]/g, ''), email: n.email.trim(),
          checkIn: n.checkIn, checkOut: n.checkOut, adults: n.adults, children: n.children, addOns: n.addOns,
          promo: n.promo ? n.promo.trim().toUpperCase() : undefined, status: 'confirmed', source: n.source ?? 'Website', createdAt: new Date().toISOString(), rate: n.rate, corpId: n.corpId,
        };
        set({ bookings: [booking, ...s.bookings], messages: [msg('SMS', booking.phone, 'confirmation', `Baqsom Hotel: booking ${ref} confirmed, ${n.checkIn} to ${n.checkOut}. Thank you.`), ...s.messages] });
        return { ok: true, booking };
      },
      modifyBooking: (ref, p) => {
        const s = get();
        const b = s.bookings.find((x) => x.ref === ref);
        if (!b || b.status !== 'confirmed') return { ok: false, error: 'Booking not found or already cancelled.' };
        const nights = nightsBetween(p.checkIn, p.checkOut);
        if (p.checkIn < todayISO()) return { ok: false, error: 'Check-in cannot be in the past.' };
        if (nights < 1 || nights > SETTINGS.maxNights) return { ok: false, error: `Stay must be 1 to ${SETTINGS.maxNights} nights.` };
        if (p.adults + p.children > typeOf(b.typeId).capacity) return { ok: false, error: `This room sleeps up to ${typeOf(b.typeId).capacity} guests.` };
        let roomId = b.roomId;
        if (!isRoomFree(s.bookings, roomId, p.checkIn, p.checkOut, ref)) {
          const alt = freeRooms(ROOMS, s.bookings, b.typeId, p.checkIn, p.checkOut, ref)[0];
          if (!alt) return { ok: false, error: 'No room of this type is free for the new dates. Your booking is unchanged.' };
          roomId = alt.id;
        }
        set({ bookings: s.bookings.map((x) => (x.ref === ref ? { ...x, ...p, roomId } : x)) });
        return { ok: true };
      },
      cancelBooking: (ref) => {
        const s = get();
        const b = s.bookings.find((x) => x.ref === ref);
        if (!b || b.status !== 'confirmed' || b.stage) return { ok: false, error: 'Booking not found, already cancelled, or already checked in.' };
        const paid = paidOf(s.payments, ref);
        const r = refundFor(typeOf(b.typeId).price, paid, b.checkIn);
        const refund: Payment[] = r.refund > 0
          ? [{ id: uid('REF-'), ref, method: 'Original method', kind: 'refund', amount: r.refund, status: 'refunded', at: new Date().toISOString(), txn: uid('RFD') }]
          : [];
        set({ bookings: s.bookings.map((x) => (x.ref === ref ? { ...x, status: 'cancelled' } : x)), payments: [...refund, ...s.payments] });
        return { ok: true, refund: r.refund, kept: r.kept };
      },
      recordPayment: (p) => {
        const pay: Payment = { ...p, id: uid('PAY-'), at: new Date().toISOString(), txn: uid('TXN') };
        set({ payments: [pay, ...get().payments] });
        return pay;
      },
      addEnquiry: (e) => set({ enquiries: [{ ...e, id: uid('ENQ-'), at: new Date().toISOString() }, ...get().enquiries] }),
    }),
    {
      name: 'baqsom-demo',
      version: 2,
      onRehydrateStorage: () => (st) => { if (st?.rates) applyRates(st.rates); },
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as unknown as State,
    },
  ),
);

export const bookingTotal = stayTotal;



// ---------- Phase 2 actions ----------
const now = () => new Date().toISOString();
const msg = (channel: Msg['channel'], to: string, kind: string, body: string): Msg => ({ id: uid('MSG-'), channel, to, kind, body, at: now() });
type Set = (f: Partial<State> | ((s: State) => Partial<State>)) => void;
const cap = (r: string) => r[0].toUpperCase() + r.slice(1);

function actions(set: Set, get: () => State) {
  const au = (action: string, detail: string, who?: string): Audit => ({ id: uid('AU-'), at: now(), who: who ?? cap(get().role), action, detail });
  const cleanTask = (roomId: string): HkTask => ({ id: uid('T-'), roomId, kind: 'clean', title: 'Clean after checkout', status: 'todo', at: now() });
  const find = (ref: string) => get().bookings.find((b) => b.ref === ref);
  const upd = (ref: string, p: Partial<Booking>) => get().bookings.map((b) => (b.ref === ref ? { ...b, ...p } : b));

  return {
    setStayRef: (stayRef: string | null) => set({ stayRef }),
    setNote: (phone: string, note: string) => set({ notes: { ...get().notes, [phone]: note } }),
    addCorp: (c: Omit<Corp, 'id'>) => set({ corporates: [...get().corporates, { ...c, id: uid('c') }] }),

    checkIn: (ref: string): Result => {
      const s = get(); const b = find(ref); const t = todayISO();
      if (!b || b.status !== 'confirmed' || b.stage) return { ok: false, error: 'This booking cannot be checked in.' };
      if (b.checkIn > t) return { ok: false, error: `Arrival is ${b.checkIn}. Check-in opens on the arrival date.` };
      if (b.checkOut <= t) return { ok: false, error: 'This stay has already ended.' };
      const st = s.roomState[b.roomId];
      if (st && st !== 'ready') return { ok: false, error: `Room ${roomNo(b.roomId)} is not ready (${st === 'ooo' ? 'out of order' : st}). Move the guest to another room.` };
      if (s.bookings.some((x) => x.roomId === b.roomId && x.stage === 'in')) return { ok: false, error: 'The room is still occupied.' };
      set({ bookings: upd(ref, { stage: 'in', checkedInAt: now() }), audit: [au('Check-in', `${ref} into room ${roomNo(b.roomId)}`), ...s.audit] });
      return { ok: true };
    },

    checkOut: (ref: string, method: string): Result<{ paid: number; refund: number }> => {
      const s = get(); const b = find(ref); const t = todayISO();
      if (!b || b.stage !== 'in') return { ok: false, error: 'Guest is not checked in.' };
      const early = b.checkOut > t && b.checkIn < t;
      const nb = early ? { ...b, checkOut: t } : b;
      const f = folioOf(nb, s.charges, s.payments);
      const pays: Payment[] = [];
      let paid = 0, refund = 0;
      if (f.balance > 0) { paid = f.balance; pays.push({ id: uid('PAY-'), ref, method, kind: 'balance', amount: paid, status: 'success', at: now(), txn: uid('TXN') }); }
      if (f.balance < 0) { refund = -f.balance; pays.push({ id: uid('REF-'), ref, method: 'Original method', kind: 'refund', amount: refund, status: 'refunded', at: now(), txn: uid('RFD') }); }
      const body = `Baqsom Hotel receipt ${ref}: total ${fmt(f.total)}, ${paid ? 'paid at checkout ' + fmt(paid) : 'balance nil'}. Thank you for staying with us.`;
      set({
        bookings: upd(ref, { stage: 'out', checkedOutAt: now(), checkOut: nb.checkOut }),
        payments: [...pays, ...s.payments],
        roomState: { ...s.roomState, [b.roomId]: 'dirty' },
        tasks: [cleanTask(b.roomId), ...s.tasks],
        messages: [msg('Email', b.email, 'receipt', body), msg('WhatsApp', b.phone, 'thank-you', `Thank you for staying at Baqsom Hotel, ${b.guestName.split(' ')[0]}. We hope to see you again!`), ...s.messages],
        audit: [...(refund ? [au('Refund', `${fmt(refund)} to ${ref} at checkout`)] : []), au('Check-out', `${ref} room ${roomNo(b.roomId)} settled ${fmt(f.total)}; cleaning task created`), ...s.audit],
      });
      return { ok: true, paid, refund };
    },

    moveRoom: (ref: string, roomId: string): Result<{ diff: number }> => {
      const s = get(); const b = find(ref); const t = todayISO();
      if (!b || b.status !== 'confirmed' || b.stage === 'out') return { ok: false, error: 'Booking cannot be moved.' };
      if (roomId === b.roomId) return { ok: false, error: 'Pick a different room.' };
      const nr = ROOMS.find((r) => r.id === roomId)!;
      if (!isRoomFree(s.bookings, roomId, b.checkIn, b.checkOut, ref)) return { ok: false, error: 'That room is booked for these dates.' };
      if (!sellable(s.roomState[roomId], b.stage ? t : b.checkIn) || (b.stage && s.roomState[roomId] && s.roomState[roomId] !== 'ready')) return { ok: false, error: 'That room is not ready for sale.' };
      const oldT = typeOf(ROOMS.find((r) => r.id === b.roomId)!.typeId); const newT = typeOf(nr.typeId);
      const nights = nightsBetween(b.stage && b.checkIn < t ? t : b.checkIn, b.checkOut);
      const base = Math.max(0, newT.price - oldT.price) * nights;
      const diff = Math.round(base * (1 + SETTINGS.serviceChargePct / 100) * (1 + SETTINGS.vatPct / 100));
      const ch: Charge[] = diff > 0 ? [{ id: uid('CH-'), ref, kind: 'room', desc: `Room change ${roomNo(b.roomId)} to ${nr.number} (${nights} night rate difference)`, amount: diff, at: now(), by: cap(get().role) }] : [];
      set({
        bookings: upd(ref, { roomId, typeId: nr.typeId, rate: b.rate ?? oldT.price }), charges: [...ch, ...s.charges],
        ...(b.stage ? { roomState: { ...s.roomState, [b.roomId]: 'dirty' as RoomState }, tasks: [cleanTask(b.roomId), ...s.tasks] } : {}),
        audit: [au('Room move', `${ref}: ${roomNo(b.roomId)} to ${nr.number}, rate difference ${fmt(diff)}`), ...s.audit],
      });
      return { ok: true, diff };
    },

    changeRate: (ref: string, rate: number): Result => {
      const b = find(ref);
      if (!b || !(rate > 0)) return { ok: false, error: 'Enter a valid nightly rate.' };
      set({ bookings: upd(ref, { rate }), audit: [au('Rate change', `${ref}: ${fmt(b.rate ?? typeOf(b.typeId).price)} to ${fmt(rate)} per night`), ...get().audit] });
      return { ok: true };
    },

    extendStay: (ref: string, newOut: string): Result<{ added: number }> => {
      const s = get(); const b = find(ref);
      if (!b || b.status !== 'confirmed' || b.stage === 'out') return { ok: false, error: 'Booking cannot be extended.' };
      if (newOut <= b.checkOut) return { ok: false, error: 'Pick a date after your current check-out.' };
      if (nightsBetween(b.checkIn, newOut) > SETTINGS.maxNights) return { ok: false, error: `Maximum stay is ${SETTINGS.maxNights} nights.` };
      if (s.roomState[b.roomId] === 'ooo') return { ok: false, error: 'This room is out of order.' };
      if (!isRoomFree(s.bookings, b.roomId, b.checkOut, newOut, ref)) {
        const m = maxExtend(s.bookings, b);
        return { ok: false, error: `Your room is reserved from ${m}. You can extend up to ${m} at most, or ask reception to move you.` };
      }
      const added = stayTotal({ ...b, checkOut: newOut }).total - stayTotal(b).total;
      set({ bookings: upd(ref, { checkOut: newOut }), audit: [au('Extend stay', `${ref} to ${newOut}, +${fmt(added)}`), ...s.audit] });
      return { ok: true, added };
    },

    addCharge: (ref: string, kind: Charge['kind'], desc: string, amount: number) =>
      set({ charges: [{ id: uid('CH-'), ref, kind, desc, amount, at: now(), by: cap(get().role) }, ...get().charges] }),

    prCheckin: (ref: string, p: { name: string; phone: string; arrival: string }) =>
      set({ bookings: upd(ref, { pre: { ...p, at: now() } }), audit: [au('Pre-check-in', `${ref} arrival ${p.arrival}`, 'Guest'), ...get().audit] }),

    placeOrder: (o: { kind: Order['kind']; where: string; ref?: string; lines: Order['lines']; pay: Order['pay'] }): Result<{ order: Order }> => {
      const s = get();
      if (!o.lines.length) return { ok: false, error: 'Add at least one item.' };
      if (o.lines.some((l) => s.menu.find((m) => m.name === l.name)?.soldOut)) return { ok: false, error: 'An item in your order is sold out.' };
      const b = o.ref ? find(o.ref) : undefined;
      if (o.pay === 'room' && (!b || b.stage !== 'in')) return { ok: false, error: 'Room charges are only for checked-in guests.' };
      const total = o.lines.reduce((x, l) => x + l.price * l.qty, 0);
      const order: Order = { ...o, id: uid('ORD-'), total, status: 'received', at: now(), by: cap(get().role) };
      const ch: Charge[] = o.pay === 'room' ? [{ id: uid('CH-'), ref: o.ref!, kind: 'restaurant', desc: `Room service ${order.id}`, amount: total, at: now(), by: order.by }] : [];
      set({ orders: [order, ...s.orders], charges: [...ch, ...s.charges] });
      return { ok: true, order };
    },
    setOrderStatus: (id: string, status: OrderStatus) => set({ orders: get().orders.map((o) => (o.id === id ? { ...o, status } : o)) }),
    toggleSoldOut: (id: string) => set({ menu: get().menu.map((m) => (m.id === id ? { ...m, soldOut: !m.soldOut } : m)) }),
    setMenuPrice: (id: string, price: number) => set({ menu: get().menu.map((m) => (m.id === id ? { ...m, price } : m)) }),

    startTask: (id: string, staffId?: string) => {
      const s = get(); const t = s.tasks.find((x) => x.id === id)!;
      set({
        tasks: s.tasks.map((x) => (x.id === id ? { ...x, status: 'doing', staffId: staffId ?? x.staffId } : x)),
        roomState: t.kind === 'clean' && s.roomState[t.roomId] !== 'ooo' ? { ...s.roomState, [t.roomId]: 'cleaning' } : s.roomState,
      });
    },
    finishTask: (id: string) => {
      const s = get(); const t = s.tasks.find((x) => x.id === id)!;
      if (t.kind === 'request') return set({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, status: 'passed' } : x)) });
      set({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, status: 'done' } : x)), roomState: s.roomState[t.roomId] === 'ooo' ? s.roomState : { ...s.roomState, [t.roomId]: 'cleaned' } });
    },
    inspect: (id: string, pass: boolean, note: string) => {
      const s = get(); const t = s.tasks.find((x) => x.id === id)!;
      const rs = s.roomState[t.roomId] === 'ooo' ? s.roomState : { ...s.roomState, [t.roomId]: (pass ? 'ready' : 'dirty') as RoomState };
      set({
        tasks: s.tasks.map((x) => (x.id === id ? { ...x, status: pass ? 'passed' : 'todo', note: note || (pass ? 'Inspected OK' : 'Failed inspection, re-clean') } : x)),
        roomState: rs, audit: [au(pass ? 'Inspection passed' : 'Inspection failed', `Room ${roomNo(t.roomId)}${pass ? ': now available for sale' : ': re-clean needed'}`), ...s.audit],
      });
    },
    request: (ref: string, title: string, laundryPieces?: number): Result => {
      const b = find(ref);
      if (!b || b.stage !== 'in') return { ok: false, error: 'Requests are available once you are checked in.' };
      const task: HkTask = { id: uid('T-'), roomId: b.roomId, kind: 'request', title, status: 'todo', at: now() };
      const ch: Charge[] = laundryPieces ? [{ id: uid('CH-'), ref, kind: 'laundry', desc: `Laundry (${laundryPieces} pieces)`, amount: laundryPieces * LAUNDRY_PRICE, at: now(), by: 'Guest' }] : [];
      set({ tasks: [task, ...get().tasks], charges: [...ch, ...get().charges] });
      return { ok: true };
    },
    addLost: (item: string, place: string) => set({ lostFound: [{ id: uid('LF-'), item, place, at: now(), status: 'held' }, ...get().lostFound] }),
    returnLost: (id: string, to: string) => set({ lostFound: get().lostFound.map((l) => (l.id === id ? { ...l, status: 'returned', returnedTo: to } : l)), audit: [au('Lost and found returned', `${id} to ${to}`), ...get().audit] }),

    addTicket: (t: { roomId?: string; area: string; title: string; priority: Ticket['priority']; ooo: boolean }): Result => {
      const s = get();
      const ooo = !!t.roomId && t.ooo && t.priority === 'urgent';
      if (ooo && s.bookings.some((b) => b.roomId === t.roomId && b.stage === 'in')) return { ok: false, error: 'A guest is in that room. Move the guest first, then mark the room out of order.' };
      const tk: Ticket = { id: uid('MT-'), ...t, ooo, status: 'open', at: now() };
      set({ tickets: [tk, ...s.tickets], roomState: ooo ? { ...s.roomState, [t.roomId!]: 'ooo' } : s.roomState });
      return { ok: true };
    },
    setTicket: (id: string, p: Partial<Ticket>): Result => {
      const s = get(); const t = s.tickets.find((x) => x.id === id)!;
      const done = p.status === 'resolved';
      const stillOoo = (r: string) => s.tickets.some((x) => x.id !== id && x.roomId === r && x.ooo && x.status !== 'resolved');
      const release = done && t.ooo && t.roomId && !stillOoo(t.roomId);
      set({
        tickets: s.tickets.map((x) => (x.id === id ? { ...x, ...p, resolvedAt: done ? now() : x.resolvedAt } : x)),
        roomState: release ? { ...s.roomState, [t.roomId!]: 'dirty' } : s.roomState,
        tasks: release ? [cleanTask(t.roomId!), ...s.tasks] : s.tasks,
      });
      return { ok: true };
    },

    createPO: (supplierId: string, lines: { stockId: string; qty: number }[]) => set({ pos: [{ id: uid('PO-'), supplierId, lines, status: 'ordered', at: now() }, ...get().pos] }),
    receivePO: (id: string) => {
      const s = get(); const po = s.pos.find((p) => p.id === id)!;
      set({
        pos: s.pos.map((p) => (p.id === id ? { ...p, status: 'received' } : p)),
        stock: s.stock.map((k) => ({ ...k, qty: k.qty + (po.lines.find((l) => l.stockId === k.id)?.qty ?? 0) })),
        audit: [au('Goods received', id), ...s.audit],
      });
    },
    cycleShift: (staffId: string, day: number) => {
      const r = get().roster; const row = [...r[staffId]];
      row[day] = ['Morning', 'Afternoon', 'Night', 'Off'][(['Morning', 'Afternoon', 'Night', 'Off'].indexOf(row[day]) + 1) % 4];
      set({ roster: { ...r, [staffId]: row } });
    },
    sign: (staffId: string, out: boolean) => {
      const s = get(); const d = todayISO();
      set({ attendance: out ? s.attendance.map((a) => (a.staffId === staffId && a.date === d && !a.out ? { ...a, out: now() } : a)) : [{ id: uid('AT-'), staffId, date: d, in: now() }, ...s.attendance] });
    },
    sendReminders: () => {
      const s = get(); const tm = addDays(todayISO(), 1);
      const todo = s.bookings.filter((b) => b.status === 'confirmed' && b.checkIn === tm && !b.stage && !s.messages.some((m) => m.kind === 'reminder' && m.body.includes(b.ref)));
      set({ messages: [...todo.map((b) => msg('SMS', b.phone, 'reminder', `Baqsom Hotel: ${b.ref} arrives tomorrow. Pre-check-in under My stay. Check-in from 2:00 PM.`)), ...s.messages] });
      return todo.length;
    },
    addFeedback: (f: { ref: string; rating: number; comment: string; kind: Feedback['kind'] }) => {
      const b = find(f.ref)!;
      set({ feedback: [{ id: uid('FB-'), ...f, room: roomNo(b.roomId), guest: b.guestName, status: f.kind === 'complaint' ? 'open' : 'resolved', at: now() }, ...get().feedback] });
    },
    resolveFeedback: (id: string) => set({ feedback: get().feedback.map((f) => (f.id === id ? { ...f, status: 'resolved' } : f)) }),

    closeDay: (): Result => {
      const s = get(); const d = todayISO();
      if (s.closedDays.some((c) => c.date === d)) return { ok: false, error: 'Today is already closed.' };
      const inh = s.bookings.filter((b) => b.stage === 'in');
      const revenue = inh.reduce((x, b) => x + Math.round(stayTotal(b).total / Math.max(1, nightsBetween(b.checkIn, b.checkOut))), 0);
      const sat = (iso: string) => iso.slice(0, 10) === d || new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }) === d;
      const collected = s.payments.filter((p) => sat(p.at)).reduce((x, p) => x + (p.status === 'success' ? p.amount : p.status === 'refunded' ? -p.amount : 0), 0);
      const sales = s.orders.filter((o) => sat(o.at)).reduce((x, o) => x + o.total, 0);
      const exceptions = s.bookings.filter((b) => b.status === 'confirmed' && ((b.stage === 'in' && b.checkOut <= d) || (!b.stage && b.checkIn < d && b.checkOut > d))).length;
      set({ closedDays: [{ date: d, at: now(), by: cap(s.role), revenue, collected, sales, exceptions }, ...s.closedDays], audit: [au('Night audit', `Day ${d} closed`), ...s.audit] });
      get().sendReminders();
      return { ok: true };
    },
  };
}


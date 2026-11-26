import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ROOMS, typeOf } from './data';
import {
  addDays, calcPrice, freeRooms, isRoomFree, nightsBetween, paidOf, promoPct, refundFor, todayISO, validEmail, validPhone,
  type Booking, type Enquiry, type Payment,
} from './lib';
import { SETTINGS } from './settings';

export type Role = 'guest' | 'receptionist' | 'housekeeping' | 'restaurant' | 'maintenance' | 'manager' | 'owner';
export const ROLES: Role[] = ['guest', 'receptionist', 'housekeeping', 'restaurant', 'maintenance', 'manager', 'owner'];

type Result<T = {}> = ({ ok: true } & T) | { ok: false; error: string };

export type NewBooking = {
  typeId: string; checkIn: string; checkOut: string; adults: number; children: number; addOns: string[];
  promo?: string; guestName: string; phone: string; email: string; source?: string;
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
    mk('BQS-G7H8J2', 'r102', 'Tunde Adeyemi', '+2347013456789', 2, 5, 2, [], 'Walk-in'),
    mk('BQS-K3L4M5', 'r301', 'Ngozi Eze', '+2348054567890', 1, 4, 3, ['lateCheckout'], 'Website', 'WELCOME10'),
    mk('BQS-N6P7Q8', 'r401', 'Emeka Nwosu', '+2349025678901', 5, 8, 2, ['pickup', 'breakfast'], 'Phone'),
    mk('BQS-R9S2T3', 'r202', 'Funke Adebayo', '+2348096789012', 3, 6, 2, [], 'Website'),
    mk('BQS-U4V5W6', 'r103', 'Ibrahim Musa', '+2347037890123', 7, 9, 1, ['breakfast'], 'Corporate'),
    mk('BQS-X7Y8Z2', 'r203', 'Blessing Okoro', '+2348108901234', -2, 0, 2, [], 'Website'),
  ];
  const price = (b: Booking) => calcPrice(typeOf(b.typeId).price, nightsBetween(b.checkIn, b.checkOut), b.addOns, b.promo).total;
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
  return { bookings, payments, enquiries };
}

type State = ReturnType<typeof seed> & {
  role: Role; theme: 'light' | 'dark'; consent: boolean;
  setRole: (r: Role) => void; toggleTheme: () => void; acceptConsent: () => void; reset: () => void;
  createBooking: (n: NewBooking) => Result<{ booking: Booking }>;
  modifyBooking: (ref: string, p: { checkIn: string; checkOut: string; adults: number; children: number }) => Result;
  cancelBooking: (ref: string) => Result<{ refund: number; kept: number }>;
  recordPayment: (p: Omit<Payment, 'id' | 'at' | 'txn'>) => Payment;
  addEnquiry: (e: Omit<Enquiry, 'id' | 'at'>) => void;
};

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
      reset: () => {
        document.documentElement.classList.remove('dark');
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
        const room = freeRooms(ROOMS, s.bookings, n.typeId, n.checkIn, n.checkOut)[0];
        if (!room) return { ok: false, error: 'Sorry, that room type was just booked for these dates. Please pick other dates or a different room.' };
        let ref = '';
        do ref = 'BQS-' + Math.random().toString(36).slice(2, 8).toUpperCase(); while (s.bookings.some((b) => b.ref === ref));
        const booking: Booking = {
          ref, roomId: room.id, typeId: n.typeId, guestName: n.guestName.trim(), phone: n.phone.replace(/[\s-]/g, ''), email: n.email.trim(),
          checkIn: n.checkIn, checkOut: n.checkOut, adults: n.adults, children: n.children, addOns: n.addOns,
          promo: n.promo ? n.promo.trim().toUpperCase() : undefined, status: 'confirmed', source: n.source ?? 'Website', createdAt: new Date().toISOString(),
        };
        set({ bookings: [booking, ...s.bookings] });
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
        if (!b || b.status !== 'confirmed') return { ok: false, error: 'Booking not found or already cancelled.' };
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
      version: 1,
      partialize: (s) => ({ bookings: s.bookings, payments: s.payments, enquiries: s.enquiries, role: s.role, theme: s.theme, consent: s.consent }),
    },
  ),
);

export const bookingTotal = (b: Booking) =>
  calcPrice(typeOf(b.typeId).price, nightsBetween(b.checkIn, b.checkOut), b.addOns, b.promo);

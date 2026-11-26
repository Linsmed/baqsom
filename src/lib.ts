import { SETTINGS } from './settings';

export type RoomType = {
  id: string; name: string; price: number; capacity: number; beds: string; size: string;
  blurb: string; features: string[]; hue: string;
};
export type Room = { id: string; number: string; typeId: string; floor: number };
export type Booking = {
  ref: string; roomId: string; typeId: string; guestName: string; phone: string; email: string;
  checkIn: string; checkOut: string; adults: number; children: number; addOns: string[];
  promo?: string; status: 'confirmed' | 'cancelled'; source: string; createdAt: string;
  // Phase 2 (all optional so Phase 1 data still works)
  stage?: 'in' | 'out'; rate?: number; corpId?: string; checkedInAt?: string; checkedOutAt?: string;
  pre?: { name: string; phone: string; arrival: string; at: string };
};
export type Payment = {
  id: string; ref: string; method: string; kind: 'deposit' | 'full' | 'balance' | 'refund' | 'hotel';
  amount: number; status: 'success' | 'failed' | 'pending' | 'refunded'; at: string; txn: string;
};
export type Enquiry = {
  id: string; kind: string; name: string; phone: string; email: string; date: string;
  guests: number; message: string; at: string;
};

export const fmt = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');
export const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const nightsBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const fmtDate = (iso: string) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }) + ' WAT';

/** Two stays overlap when each starts before the other ends. Check-out day = next check-in day is allowed. */
export const overlaps = (aIn: string, aOut: string, bIn: string, bOut: string) => aIn < bOut && bIn < aOut;

export const isRoomFree = (bookings: Booking[], roomId: string, checkIn: string, checkOut: string, ignoreRef?: string) =>
  !bookings.some(
    (b) => b.status === 'confirmed' && b.roomId === roomId && b.ref !== ignoreRef && overlaps(b.checkIn, b.checkOut, checkIn, checkOut),
  );

export const freeRooms = (rooms: Room[], bookings: Booking[], typeId: string, checkIn: string, checkOut: string, ignoreRef?: string) =>
  rooms.filter((r) => r.typeId === typeId && isRoomFree(bookings, r.id, checkIn, checkOut, ignoreRef));

export const promoPct = (code?: string) => (code ? SETTINGS.promoCodes[code.trim().toUpperCase()] : undefined);

export function calcPrice(rate: number, nights: number, addOns: string[], promo?: string) {
  const room = rate * nights;
  const extras = SETTINGS.addOns
    .filter((a) => addOns.includes(a.id))
    .map((a) => ({ ...a, total: a.id === 'breakfast' ? a.price * nights : a.price }));
  const addOnsTotal = extras.reduce((s, a) => s + a.total, 0);
  const subtotal = room + addOnsTotal;
  const pct = promoPct(promo) ?? 0;
  const discount = Math.round((subtotal * pct) / 100);
  const net = subtotal - discount;
  const service = Math.round((net * SETTINGS.serviceChargePct) / 100);
  const vat = Math.round(((net + service) * SETTINGS.vatPct) / 100);
  return { nights, rate, room, extras, addOnsTotal, subtotal, pct, discount, service, vat, total: net + service + vat };
}

export const paidOf = (payments: Payment[], ref: string) =>
  payments.filter((p) => p.ref === ref).reduce((s, p) => s + (p.status === 'success' ? p.amount : p.status === 'refunded' ? -p.amount : 0), 0);

export function refundFor(rate: number, paid: number, checkIn: string) {
  const start = Date.parse(`${checkIn}T${String(SETTINGS.checkInHour).padStart(2, '0')}:00:00+01:00`);
  const hours = (start - Date.now()) / 36e5;
  if (hours >= SETTINGS.freeCancelHours) return { refund: paid, kept: 0, free: true };
  const kept = Math.round(rate * (1 + SETTINGS.serviceChargePct / 100) * (1 + SETTINGS.vatPct / 100));
  const k = Math.min(kept, paid);
  return { refund: Math.max(0, paid - k), kept: k, free: false };
}

export const validPhone = (p: string) => /^(\+234|0)[789][01]\d{8}$/.test(p.replace(/[\s-]/g, ''));
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);


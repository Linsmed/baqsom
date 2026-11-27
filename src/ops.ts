import { ROOMS, typeOf } from './data';
import { addDays, calcPrice, nightsBetween, paidOf, todayISO, type Booking, type Payment } from './lib';
import type { Role } from './store';

export type RoomState = 'ready' | 'dirty' | 'cleaning' | 'cleaned' | 'ooo';
export type Charge = { id: string; ref: string; kind: 'restaurant' | 'laundry' | 'extra' | 'room'; desc: string; amount: number; at: string; by: string };
export type MenuItem = { id: string; name: string; price: number; cat: 'Food' | 'Drinks' | 'Bar'; soldOut: boolean };
export type OrderStatus = 'received' | 'preparing' | 'ready' | 'served';
export type Order = {
  id: string; kind: 'table' | 'takeaway' | 'room'; where: string; ref?: string; lines: { name: string; price: number; qty: number }[];
  total: number; pay: 'room' | 'cash' | 'transfer'; status: OrderStatus; at: string; by: string;
};
export type HkTask = {
  id: string; roomId: string; kind: 'clean' | 'request'; title: string; status: 'todo' | 'doing' | 'done' | 'passed'; staffId?: string; note?: string; at: string;
};
export type LostItem = { id: string; item: string; place: string; at: string; status: 'held' | 'returned'; returnedTo?: string };
export type Ticket = {
  id: string; roomId?: string; area: string; title: string; priority: 'low' | 'normal' | 'urgent'; status: 'open' | 'assigned' | 'in progress' | 'resolved';
  tech?: string; at: string; resolvedAt?: string; ooo?: boolean;
};
export type StockItem = { id: string; name: string; unit: string; qty: number; min: number; supplierId: string };
export type Supplier = { id: string; name: string; contact: string; phone: string };
export type PO = { id: string; supplierId: string; lines: { stockId: string; qty: number }[]; status: 'ordered' | 'received'; at: string };
export type Staff = { id: string; name: string; title: string; role: Role; phone: string };
export type Attendance = { id: string; staffId: string; date: string; in: string; out?: string };
export type Msg = { id: string; channel: 'SMS' | 'Email' | 'WhatsApp'; to: string; kind: string; body: string; at: string };
export type Audit = { id: string; at: string; who: string; action: string; detail: string };
export type Feedback = { id: string; ref: string; room: string; guest: string; rating: number; comment: string; kind: 'rating' | 'complaint'; status: 'open' | 'resolved'; at: string };
export type Corp = { id: string; name: string; contact: string; discountPct: number; terms: string };
export type DayClose = { date: string; at: string; by: string; revenue: number; collected: number; sales: number; exceptions: number };

export const SHIFTS = ['Morning', 'Afternoon', 'Night', 'Off'];
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const LAUNDRY_PRICE = 800;

export const stayTotal = (b: Booking) => calcPrice(b.rate ?? typeOf(b.typeId).price, nightsBetween(b.checkIn, b.checkOut), b.addOns, b.promo);

export function folioOf(b: Booking, charges: Charge[], payments: Payment[]) {
  const room = stayTotal(b);
  const mine = charges.filter((c) => c.ref === b.ref);
  const total = room.total + mine.reduce((s, c) => s + c.amount, 0);
  const paid = paidOf(payments, b.ref);
  return { room, charges: mine, total, paid, balance: total - paid };
}

/** Rooms can be sold for stays starting today only when ready (cleaned AND inspected). Out of order blocks all dates. */
export const sellable = (st: RoomState | undefined, checkIn: string) => (st === 'ooo' ? false : !st || st === 'ready' ? true : checkIn > todayISO());

export type RoomLabel = 'available' | 'reserved' | 'occupied' | 'dirty' | 'cleaning' | 'awaiting inspection' | 'out of order';
export function roomLabel(roomId: string, bookings: Booking[], st: RoomState | undefined): RoomLabel {
  const t = todayISO();
  if (st === 'ooo') return 'out of order';
  if (bookings.some((b) => b.roomId === roomId && b.stage === 'in')) return 'occupied';
  if (st === 'dirty') return 'dirty';
  if (st === 'cleaning') return 'cleaning';
  if (st === 'cleaned') return 'awaiting inspection';
  if (bookings.some((b) => b.roomId === roomId && b.status === 'confirmed' && !b.stage && b.checkIn === t)) return 'reserved';
  return 'available';
}

/** Latest check-out date allowed (the next booking's check-in on the same room), or undefined if open-ended. */
export const maxExtend = (bookings: Booking[], b: Booking) =>
  bookings.filter((x) => x.status === 'confirmed' && x.roomId === b.roomId && x.ref !== b.ref && x.checkIn >= b.checkOut).map((x) => x.checkIn).sort()[0];

export const roomNo = (id?: string) => ROOMS.find((r) => r.id === id)?.number ?? '-';
export const floorOf = (id: string) => ROOMS.find((r) => r.id === id)?.floor ?? 1;

export function seedOps(bookings: Booking[]) {
  const t = todayISO();
  const iso = (h: number, m = 0, d = 0) => new Date(`${addDays(t, d)}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+01:00`).toISOString();
  const staff: Staff[] = [
    { id: 's1', name: 'Adebayo Ogunleye', title: 'General Manager', role: 'manager', phone: '+2348030001001' },
    { id: 's2', name: 'Chidinma Eze', title: 'Receptionist', role: 'receptionist', phone: '+2348030001002' },
    { id: 's3', name: 'Yusuf Lawal', title: 'Night Receptionist', role: 'receptionist', phone: '+2348030001003' },
    { id: 's4', name: 'Bukola Adeniyi', title: 'Housekeeping Supervisor', role: 'housekeeping', phone: '+2348030001004' },
    { id: 's5', name: 'Mary Udoh', title: 'Room Attendant', role: 'housekeeping', phone: '+2348030001005' },
    { id: 's6', name: 'Sunday Ojo', title: 'Room Attendant', role: 'housekeeping', phone: '+2348030001006' },
    { id: 's7', name: 'Ifeanyi Obi', title: 'Head Chef', role: 'restaurant', phone: '+2348030001007' },
    { id: 's8', name: 'Kemi Salako', title: 'Waitress and Cashier', role: 'restaurant', phone: '+2348030001008' },
    { id: 's9', name: 'Tope Badmus', title: 'Technician (electrical)', role: 'maintenance', phone: '+2348030001009' },
    { id: 's10', name: 'Emmanuel Akpan', title: 'Technician (plumbing)', role: 'maintenance', phone: '+2348030001010' },
  ];
  const roster: Record<string, string[]> = {};
  staff.forEach((s, i) => (roster[s.id] = DAYS.map((_, d) => ((d + i) % 7 === 6 ? 'Off' : SHIFTS[(i + (d >> 1)) % 3]))));
  const m = (id: string, name: string, price: number, cat: MenuItem['cat'], soldOut = false): MenuItem => ({ id, name, price, cat, soldOut });
  const menu = [
    m('m1', 'Jollof rice with grilled chicken', 6500, 'Food'), m('m2', 'Pounded yam and egusi soup', 7500, 'Food'),
    m('m3', 'Pepper soup (goat meat)', 5500, 'Food'), m('m4', 'Suya platter', 6000, 'Food'), m('m5', 'Grilled tilapia with plantain', 9500, 'Food', true),
    m('m6', 'Fried rice with turkey', 6800, 'Food'), m('m7', 'Amala, ewedu and gbegiri', 6000, 'Food'), m('m8', 'Club sandwich and fries', 5000, 'Food'),
    m('m9', 'Chapman (jug)', 4500, 'Drinks'), m('m10', 'Zobo (glass)', 1500, 'Drinks'), m('m11', 'Palm wine (bottle)', 3000, 'Drinks', true),
    m('m12', 'Bottled water', 1000, 'Drinks'), m('m13', 'Soft drink', 1000, 'Drinks'),
    m('m14', 'Star lager', 1800, 'Bar'), m('m15', 'Heineken', 2200, 'Bar'), m('m16', 'Red wine (glass)', 4000, 'Bar'),
  ];
  const inHouse = (r: string) => bookings.find((b) => b.roomId === r && b.stage === 'in')!;
  const orders: Order[] = [
    { id: 'ORD-101', kind: 'room', where: 'Room 101', ref: inHouse('r101').ref, lines: [{ name: 'Jollof rice with grilled chicken', price: 6500, qty: 1 }, { name: 'Chapman (jug)', price: 4500, qty: 1 }], total: 11000, pay: 'room', status: 'preparing', at: iso(12, 40), by: 'Guest' },
    { id: 'ORD-102', kind: 'table', where: 'Table 3', lines: [{ name: 'Suya platter', price: 6000, qty: 2 }, { name: 'Star lager', price: 1800, qty: 2 }], total: 15600, pay: 'cash', status: 'received', at: iso(12, 55), by: 'Kemi Salako' },
    { id: 'ORD-103', kind: 'table', where: 'Table 1', lines: [{ name: 'Pounded yam and egusi soup', price: 7500, qty: 2 }], total: 15000, pay: 'transfer', status: 'served', at: iso(11, 30), by: 'Kemi Salako' },
  ];
  const charges: Charge[] = [
    { id: 'CH-1', ref: inHouse('r101').ref, kind: 'restaurant', desc: 'Room service ORD-101', amount: 11000, at: iso(12, 40), by: 'Guest' },
    { id: 'CH-2', ref: inHouse('r203').ref, kind: 'laundry', desc: 'Laundry (4 pieces)', amount: 3200, at: iso(9, 15, -1), by: 'Guest' },
    { id: 'CH-3', ref: inHouse('r302').ref, kind: 'extra', desc: 'Extra bed', amount: 10000, at: iso(15, 0, -1), by: 'Receptionist' },
  ];
  const tasks: HkTask[] = [
    { id: 'T-1', roomId: 'r102', kind: 'clean', title: 'Clean after checkout', status: 'todo', at: iso(11, 5) },
    { id: 'T-2', roomId: 'r204', kind: 'clean', title: 'Clean after checkout', status: 'doing', staffId: 's5', at: iso(10, 30) },
    { id: 'T-3', roomId: 'r202', kind: 'clean', title: 'Clean after checkout', status: 'done', staffId: 's6', at: iso(9, 45) },
    { id: 'T-4', roomId: 'r101', kind: 'request', title: 'Extra towels (2)', status: 'todo', at: iso(12, 10) },
  ];
  const tickets: Ticket[] = [
    { id: 'MT-1', roomId: 'r104', area: 'Room 104', title: 'AC not cooling', priority: 'urgent', status: 'in progress', tech: 'Tope Badmus', at: iso(8, 20), ooo: true },
    { id: 'MT-2', area: 'Lobby', title: 'Replace bulb above reception', priority: 'low', status: 'open', at: iso(9, 0) },
    { id: 'MT-3', area: 'Generator house', title: 'Routine generator service', priority: 'normal', status: 'assigned', tech: 'Emmanuel Akpan', at: iso(9, 0, -1) },
    { id: 'MT-4', roomId: 'r301', area: 'Room 301', title: 'Leaking bathroom tap', priority: 'normal', status: 'resolved', tech: 'Emmanuel Akpan', at: iso(10, 0, -5), resolvedAt: iso(14, 0, -4) },
  ];
  const suppliers: Supplier[] = [
    { id: 'sp1', name: 'Ogijo Fresh Foods', contact: 'Mrs Folake Adegoke', phone: '+2348033001122' },
    { id: 'sp2', name: 'Sagamu Beverages Ltd', contact: 'Mr Kayode Alabi', phone: '+2348055002233' },
    { id: 'sp3', name: 'Lagos Hospitality Supplies', contact: 'Ms Ngozi Ibe', phone: '+2348077003344' },
    { id: 'sp4', name: 'Ikorodu Hardware and Electricals', contact: 'Mr Sule Garba', phone: '+2348099004455' },
  ];
  const s = (id: string, name: string, unit: string, qty: number, min: number, supplierId: string): StockItem => ({ id, name, unit, qty, min, supplierId });
  const stock = [
    s('k1', 'Rice', '50kg bags', 6, 4, 'sp1'), s('k2', 'Chicken', 'kg', 12, 15, 'sp1'), s('k3', 'Egusi', 'kg', 8, 5, 'sp1'), s('k4', 'Palm oil', 'litres', 20, 10, 'sp1'),
    s('k5', 'Bottled water', 'crates', 30, 20, 'sp2'), s('k6', 'Chapman syrup', 'bottles', 2, 6, 'sp2'), s('k7', 'Star lager', 'crates', 10, 6, 'sp2'),
    s('k8', 'Toilet rolls', 'packs', 40, 30, 'sp3'), s('k9', 'Bed linen sets', 'sets', 24, 12, 'sp3'), s('k10', 'Laundry detergent', 'litres', 9, 10, 'sp3'),
    s('k11', 'LED bulbs', 'pieces', 14, 6, 'sp4'),
  ];
  const pos: PO[] = [{ id: 'PO-1001', supplierId: 'sp2', lines: [{ stockId: 'k6', qty: 12 }], status: 'ordered', at: iso(9, 30, -1) }];
  const lostFound: LostItem[] = [
    { id: 'LF-1', item: 'Black umbrella', place: 'Restaurant, table 2', at: iso(10, 0, -2), status: 'held' },
    { id: 'LF-2', item: 'Phone charger (white)', place: 'Room 203', at: iso(13, 0, -1), status: 'held' },
    { id: 'LF-3', item: 'Reading glasses', place: 'Lobby', at: iso(16, 0, -4), status: 'returned', returnedTo: 'Mr Bello' },
  ];
  const messages: Msg[] = [
    { id: 'MSG-1', channel: 'SMS', to: '+2348031234567', kind: 'confirmation', body: 'Baqsom Hotel: booking BQS-A1B2C3 confirmed. See you soon.', at: iso(9, 0, -3) },
    { id: 'MSG-2', channel: 'WhatsApp', to: '+2348062345678', kind: 'reminder', body: 'Baqsom Hotel: your stay starts tomorrow. Complete pre-check-in under My stay.', at: iso(8, 0, -1) },
  ];
  const audit: Audit[] = [
    { id: 'AU-1', at: iso(8, 5), who: 'Receptionist', action: 'Check-in', detail: 'BQS-A1B2C3 into room 101' },
    { id: 'AU-2', at: iso(11, 0), who: 'Receptionist', action: 'Check-out', detail: 'Room 102 settled, cleaning task created' },
  ];
  const feedback: Feedback[] = [
    { id: 'FB-1', ref: 'BQS-X7Y8Z2', room: '203', guest: 'Blessing Okoro', rating: 5, comment: 'Lovely room and friendly staff.', kind: 'rating', status: 'resolved', at: iso(18, 0, -1) },
    { id: 'FB-3', ref: 'BQS-Y3Z4A5', room: '302', guest: 'Kemi Balogun', rating: 4, comment: 'Comfortable bed and the AC works very well.', kind: 'rating', status: 'resolved', at: iso(20, 0, -1) },
    { id: 'FB-4', ref: 'BQS-B6C7D8', room: '402', guest: 'Olumide Fashola', rating: 5, comment: 'Great jollof rice from room service. Fast Wi-Fi.', kind: 'rating', status: 'resolved', at: iso(14, 0, -1) },
    { id: 'FB-2', ref: 'BQS-A1B2C3', room: '101', guest: 'Chinedu Okafor', rating: 2, comment: 'Water pressure was low this morning.', kind: 'complaint', status: 'open', at: iso(7, 30) },
  ];
  const corporates: Corp[] = [
    { id: 'c1', name: 'Ogun Agro Processing Ltd', contact: 'Mrs Titi Coker +2348021110011', discountPct: 15, terms: '30 days' },
    { id: 'c2', name: 'Sagamu Logistics Nigeria Ltd', contact: 'Mr Dayo Ajayi +2348022220022', discountPct: 10, terms: '14 days' },
  ];
  const attendance: Attendance[] = [{ id: 'AT-1', staffId: 's2', date: t, in: iso(7, 55) }, { id: 'AT-2', staffId: 's7', date: t, in: iso(8, 10) }];
  const roomState: Record<string, RoomState> = { r102: 'dirty', r204: 'cleaning', r202: 'cleaned', r104: 'ooo' };
  return { staff, roster, menu, orders, charges, tasks, tickets, suppliers, stock, pos, lostFound, messages, audit, feedback, corporates, attendance, roomState, closedDays: [] as DayClose[], notes: {} as Record<string, string>, stayRef: null as string | null };
}

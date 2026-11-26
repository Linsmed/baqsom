import type { Room, RoomType } from './lib';

export const ROOM_TYPES: RoomType[] = [
  { id: 'std', name: 'Standard Room', price: 45000, capacity: 2, beds: '1 queen bed', size: '22 m²', hue: 'from-emerald-800 to-emerald-600',
    blurb: 'A calm, well-lit room for business travellers and short stays.', features: ['Air conditioning', 'Wi-Fi', 'Flat-screen TV', 'Ensuite shower', 'Work desk'] },
  { id: 'dlx', name: 'Deluxe Room', price: 65000, capacity: 3, beds: '1 king bed + sofa bed', size: '30 m²', hue: 'from-teal-800 to-emerald-500',
    blurb: 'More space, a seating area and a view over the courtyard.', features: ['Air conditioning', 'Wi-Fi', 'Smart TV', 'Mini fridge', 'Seating area', 'Bathtub'] },
  { id: 'exe', name: 'Executive Suite', price: 95000, capacity: 4, beds: '1 king bed + 2 singles', size: '48 m²', hue: 'from-amber-700 to-emerald-700',
    blurb: 'A separate lounge and dining nook, ideal for families and long stays.', features: ['Separate lounge', 'Air conditioning', 'Wi-Fi', 'Kitchenette', 'Smart TV', 'Bathtub'] },
  { id: 'pres', name: 'Presidential Suite', price: 150000, capacity: 4, beds: '1 super-king bed', size: '75 m²', hue: 'from-yellow-700 to-green-900',
    blurb: 'Our top floor suite with a private lounge, dining room and balcony.', features: ['Private lounge', 'Dining room', 'Balcony', 'Butler call button', 'Smart TV', 'Jacuzzi'] },
];

// 12 placeholder rooms (numbers are placeholders until construction is complete)
export const ROOMS: Room[] = [
  ...['101', '102', '103', '104'].map((n) => ({ id: 'r' + n, number: n, typeId: 'std', floor: 1 })),
  ...['201', '202', '203', '204'].map((n) => ({ id: 'r' + n, number: n, typeId: 'dlx', floor: 2 })),
  ...['301', '302'].map((n) => ({ id: 'r' + n, number: n, typeId: 'exe', floor: 3 })),
  ...['401', '402'].map((n) => ({ id: 'r' + n, number: n, typeId: 'pres', floor: 4 })),
];

export const typeOf = (id: string) => ROOM_TYPES.find((t) => t.id === id)!;

export const FAQ = [
  ['Is the hotel open?', 'Baqsom Hotel is under construction. This site is a demo of how booking will work once we open. No real reservations are taken yet.'],
  ['What are check-in and check-out times?', 'Check-in from 2:00 PM and check-out by 12:00 noon (West Africa Time). Late checkout can be added for ₦15,000.'],
  ['Which payment methods will you accept?', 'Card, bank transfer, USSD, QR and pay at the hotel. Online payments will go through a licensed Nigerian payment provider.'],
  ['What is the cancellation policy?', 'Free cancellation up to 48 hours before check-in. After that the first night is kept.'],
  ['Do you offer airport pickup?', 'Yes, from Lagos Murtala Muhammed Airport for ₦45,000 one-way. Ogijo is roughly 60 to 90 minutes away depending on traffic.'],
  ['Is there backup power and Wi-Fi?', 'Planned: a solar and inverter system with generator backup, and free Wi-Fi in rooms and public areas.'],
  ['Can I host an event?', 'Yes. Our event hall is planned for up to 250 guests. Send an enquiry from the group and event page.'],
  ['How is my personal data handled?', 'See our privacy page. We follow the Nigeria Data Protection Act 2023.'],
];

export const MENU = [
  ['Jollof rice with grilled chicken', 6500], ['Pounded yam and egusi soup', 7500], ['Pepper soup (goat meat)', 5500],
  ['Suya platter', 6000], ['Grilled tilapia with plantain', 9500], ['Club sandwich and fries', 5000],
  ['Chapman (jug)', 4500], ['Palm wine (bottle)', 3000], ['Soft drinks and water', 1000],
] as [string, number][];

export const OFFERS = [
  { title: 'Welcome offer', text: 'Take 10% off your first stay with code WELCOME10.', code: 'WELCOME10' },
  { title: 'Weekend escape', text: 'Add breakfast to any Friday to Sunday stay for ₦8,000 a night.' },
  { title: 'Corporate rate', text: 'Companies booking 10+ nights a month get negotiated rates. Send an enquiry.' },
  { title: 'Wedding and events', text: 'Hall hire packages with catering, decor and rooms for guests.' },
];

export const AMENITIES = [
  ['Free Wi-Fi', 'In every room and public area.'], ['Backup power', 'Solar, inverter and generator planned.'],
  ['Restaurant and bar', 'Nigerian and continental dishes.'], ['Event hall', 'Up to 250 guests.'],
  ['Secure parking', 'CCTV covered, with attendants.'], ['Air conditioning', 'In every room.'],
  ['Laundry', 'Same-day service.'], ['24-hour reception', 'Front desk always staffed.'],
];

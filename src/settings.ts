// All percentages and policy numbers live here.
export const SETTINGS = {
  serviceChargePct: 10,
  vatPct: 7.5,
  depositPct: 50,
  promoCodes: { WELCOME10: 10 } as Record<string, number>, // code -> % off
  freeCancelHours: 48,
  checkInHour: 14, // 2:00 PM WAT
  maxNights: 30,
  contactPhone: '+234 803 555 0142',
  contactEmail: 'reservations@baqsomhotel.example',
  address: '23/24 Sagamu-Ikorodu Road, opposite sawmill, Lagunse, Ogijo, Ogun State, Nigeria',
  addOns: [
    { id: 'breakfast', label: 'Breakfast', price: 8000, unit: 'per night' },
    { id: 'pickup', label: 'Airport pickup (Lagos MMIA)', price: 45000, unit: 'one-way' },
    { id: 'lateCheckout', label: 'Late checkout (until 4:00 PM)', price: 15000, unit: 'once' },
  ],
};

export const CANCELLATION_POLICY =
  'Free cancellation with a full refund up to 48 hours before check-in (2:00 PM WAT). ' +
  'Inside 48 hours, or after the stay has begun, the first night (with service charge and VAT) is kept and the rest of your payment is refunded.';

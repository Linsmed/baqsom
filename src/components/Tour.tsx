import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDays, todayISO } from '../lib';
import { roomNo, stayTotal } from '../ops';
import { useStore, type Role } from '../store';
import { useTour } from '../tourState';

const S = () => useStore.getState();
let ref = '', payId = '', err = '';
const done = new Set<number>();
const bk = () => S().bookings.find((b) => b.ref === ref);
const task = () => S().tasks.find((x) => x.roomId === bk()?.roomId && x.kind === 'clean' && x.status !== 'passed');

type Step = { title: string; text: () => string; role: Role; path: () => string; act?: () => void };
const STEPS: Step[] = [
  { title: '1. Guest books a room', role: 'guest', path: () => `/confirmation/${ref}`,
    text: () => err || `Amaka Johnson books a Standard Room for 2 nights with breakfast. Booking ${ref} is confirmed and an SMS is queued. (The demo data was reset first.)`,
    act: () => {
      S().reset();
      const r = S().createBooking({ typeId: 'std', checkIn: todayISO(), checkOut: addDays(todayISO(), 2), adults: 1, children: 0, addOns: ['breakfast'], guestName: 'Amaka Johnson', phone: '+2348035550123', email: 'amaka@example.ng', source: 'Website' });
      if (r.ok) { ref = r.booking.ref; err = ''; } else err = r.error;
    } },
  { title: '2. Guest pays', role: 'guest', path: () => `/receipt/${ref}/${payId}`, text: () => 'Amaka pays the full amount by card (simulated). The receipt is shown.',
    act: () => { const b = bk(); if (b) payId = S().recordPayment({ ref, method: 'Card (simulated)', kind: 'full', amount: stayTotal(b).total, status: 'success' }).id; } },
  { title: '3. Online pre-check-in', role: 'guest', path: () => '/stay', text: () => 'She completes pre-check-in from My stay, so the front desk knows her arrival time.',
    act: () => { S().setStayRef(ref); S().prCheckin(ref, { name: 'Amaka Johnson', phone: '+2348035550123', arrival: '14:30' }); } },
  { title: '4. Digital room key', role: 'guest', path: () => '/stay', text: () => `On arrival she checks in at the kiosk. Her digital key QR for room ${roomNo(bk()?.roomId)} appears on My stay.`,
    act: () => { S().checkIn(ref); } },
  { title: '5. Orders food', role: 'guest', path: () => '/stay', text: () => 'She orders jollof rice and a Chapman jug to her room. It is charged to her bill and sent to the kitchen.',
    act: () => { S().placeOrder({ kind: 'room', where: 'Room ' + roomNo(bk()?.roomId), ref, pay: 'room', lines: [{ name: 'Jollof rice with grilled chicken', price: 6500, qty: 1 }, { name: 'Chapman (jug)', price: 4500, qty: 1 }] }); } },
  { title: '6. Controls the room', role: 'guest', path: () => '/myroom', text: () => 'She applies the Welcome scene: lights at 90%, AC at 23°C, curtains open. Try the controls yourself.',
    act: () => { S().setStayRef(ref); const id = bk()?.roomId; if (id) S().applyScene(id, 'Welcome'); } },
  { title: '7. Checks out', role: 'guest', path: () => '/stay', text: () => 'She settles the bill, checks out and leaves a 5-star rating. Loyalty points are added. The room becomes dirty and a cleaning task is created.',
    act: () => { S().checkOut(ref, 'Card (simulated)'); S().addFeedback({ ref, rating: 5, comment: 'Smooth stay, lovely room and quick room service.', kind: 'rating' }); } },
  { title: '8. Housekeeping cleans', role: 'housekeeping', path: () => '/staff/tasks', text: () => 'Housekeeping starts and finishes the cleaning task. The room now waits for inspection.',
    act: () => { const t = task(); if (t) { S().startTask(t.id, 's5'); S().finishTask(t.id); } } },
  { title: '9. Inspection', role: 'housekeeping', path: () => '/staff/tasks', text: () => 'The supervisor inspects and passes the room. It is available for sale again.',
    act: () => { const t = task(); if (t) S().inspect(t.id, true, 'Inspected OK'); } },
  { title: '10. Owner dashboard', role: 'owner', path: () => '/staff/insights', text: () => "The owner's dashboard now includes Amaka's stay and room service in revenue, ADR and RevPAR. That is the whole guest journey.",
    act: () => {} },
];

export default function Tour() {
  const { step, set } = useTour();
  const nav = useNavigate();
  useStore((s) => s.bookings); // re-render when the tour changes the store
  useEffect(() => {
    if (step === null) return;
    const st = STEPS[step];
    if (!done.has(step)) { done.add(step); st.act?.(); }
    S().login(st.role);
    nav(st.path());
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  if (step === null) return null;
  const st = STEPS[step];
  const close = () => { done.clear(); ref = ''; set(null); };
  return (
    <div className="fixed bottom-20 left-1/2 z-50 w-[min(94vw,36rem)] -translate-x-1/2 rounded-2xl border-2 border-gold bg-surface p-4 shadow-2xl print:hidden" role="dialog" aria-label="Guided demo tour">
      <p className="text-xs uppercase tracking-wider text-ink-muted">Guided demo · as {st.role}</p>
      <h2 className="text-lg font-bold text-brand">{st.title}</h2>
      <p className="mt-1 text-sm">{st.text()}</p>
      <div className="mt-3 flex items-center gap-1" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((_, i) => <span key={i} className={`h-2 w-2 rounded-full ${i === step ? 'bg-gold' : i < step ? 'bg-brand' : 'bg-line'}`} />)}
      </div>
      <div className="mt-3 flex gap-2">
        <button className="btn-outline" disabled={step === 0} onClick={() => set(step - 1)}>Back</button>
        <button className="btn-outline" onClick={close}>Skip</button>
        <button className="btn-primary ml-auto" onClick={() => (step === STEPS.length - 1 ? close() : set(step + 1))}>{step === STEPS.length - 1 ? 'Finish' : 'Next'}</button>
      </div>
    </div>
  );
}

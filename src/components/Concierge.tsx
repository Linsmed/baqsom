import { useState } from 'react';
import { ROOM_TYPES } from '../data';
import { fmt } from '../lib';
import { SETTINGS } from '../settings';
import { useStore } from '../store';

function reply(q: string): string {
  const t = q.toLowerCase();
  if (/room|price|rate|cost|suite|how much|night/.test(t)) return 'Our rooms per night: ' + ROOM_TYPES.map((r) => `${r.name} ${fmt(r.price)}`).join(', ') + '. Service charge and VAT are added. Use the Book now button to reserve.';
  if (/direction|where|address|locat|find you|map|sawmill/.test(t)) return `We are at ${SETTINGS.address}. Coming from Sagamu or Ikorodu, look for the sawmill and we are opposite it. From Lagos MMIA it is about 60 to 90 minutes.`;
  if (/restaurant|food|eat|breakfast|dinner|lunch|bar|menu|hour/.test(t)) return 'The restaurant and bar are open daily from 7:00 AM to 11:00 PM. Try jollof rice with grilled chicken (₦6,500) or pounded yam and egusi (₦7,500). Breakfast add-on is ₦8,000 a night.';
  if (/service|wifi|wi-fi|laundry|pickup|airport|parking|event|hall|pay|check/.test(t)) return 'We offer free Wi-Fi, laundry (₦800 a piece), airport pickup (₦45,000 one-way), secure parking, an event hall for up to 250 guests, and 24-hour reception. Check-in is from 2:00 PM and check-out by 12:00 noon.';
  if (/hi|hello|hey|good/.test(t)) return 'Hello, welcome to Baqsom Hotel. Ask me about rooms, prices, directions, the restaurant or our services.';
  return "I'm not sure about that one. I can help with rooms, prices, directions, the restaurant and services, or you can talk to a staff member.";
}

export function Concierge() {
  const addHandover = useStore((s) => s.addHandover);
  const consent = useStore((s) => s.consent);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [log, setLog] = useState<{ me: boolean; t: string }[]>([{ me: false, t: 'Hello, I am the Baqsom AI concierge. How can I help?' }]);
  const lastQ = [...log].reverse().find((m) => m.me)?.t ?? 'Guest asked to speak to staff';
  const send = (q: string) => { if (!q.trim()) return; setLog((l) => [...l, { me: true, t: q }, { me: false, t: reply(q) }]); setText(''); };
  return (
    <div className={`fixed right-4 z-40 print:hidden ${consent ? 'bottom-4' : 'bottom-24'}`}>
      {open && (
        <div className="mb-2 flex h-96 w-80 max-w-[90vw] flex-col rounded-2xl border border-line bg-surface shadow-xl" role="dialog" aria-label="AI concierge">
          <div className="rounded-t-2xl bg-brand p-3 font-semibold text-white">Baqsom AI concierge (demo)</div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {log.map((m, i) => <p key={i} className={`max-w-[90%] rounded-xl p-2 ${m.me ? 'ml-auto bg-gold-soft' : 'bg-brand-soft'}`}>{m.t}</p>)}
          </div>
          <div className="flex flex-wrap gap-1 px-3 pb-1">{['Room prices', 'Directions', 'Restaurant hours', 'Services'].map((c) => <button key={c} className="rounded-full border border-line px-2 py-1 text-xs" onClick={() => send(c)}>{c}</button>)}</div>
          <button className="mx-3 mb-1 text-left text-xs underline" onClick={() => { addHandover('Website visitor', lastQ); setLog((l) => [...l, { me: false, t: 'A staff member has been notified at reception and will contact you shortly.' }]); }}>Talk to a staff member</button>
          <form className="flex gap-2 border-t border-line p-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input className="input" placeholder="Ask a question" value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" /><button className="btn-primary !px-3">Send</button>
          </form>
        </div>
      )}
      <button className="btn-gold ml-auto flex shadow-lg" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Close chat' : 'Chat with us'}</button>
    </div>
  );
}

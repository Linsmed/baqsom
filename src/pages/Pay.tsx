import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { typeOf } from '../data';
import { fmt, fmtDate, fmtTime, paidOf, type Payment } from '../lib';
import { bookingTotal, useStore } from '../store';
import { SETTINGS } from '../settings';
import { Breakdown, Logo, Notice, Title } from '../components/ui';

const METHODS = ['Card', 'Bank transfer', 'USSD', 'QR', 'Pay at hotel'] as const;
type Method = (typeof METHODS)[number];

export function Pay() {
  const { ref } = useParams();
  const { bookings, payments, recordPayment } = useStore();
  const b = bookings.find((x) => x.ref === ref);
  const [method, setMethod] = useState<Method>('Card');
  const [plan, setPlan] = useState<'deposit' | 'full'>('deposit');
  const [fail, setFail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Payment | null>(null);
  const [card, setCard] = useState({ num: '', exp: '', cvv: '' });
  const [err, setErr] = useState('');

  if (!b) return <div><Title>Booking not found</Title><Link to="/manage" className="btn-primary">Find a booking</Link></div>;
  const total = bookingTotal(b).total;
  const paid = paidOf(payments, b.ref);
  const due = Math.max(0, total - paid);
  const deposit = Math.round((total * SETTINGS.depositPct) / 100);
  const isFirst = paid === 0;
  const amount = isFirst && plan === 'deposit' ? Math.min(deposit, due) : due;
  const kind: Payment['kind'] = method === 'Pay at hotel' ? 'hotel' : !isFirst ? 'balance' : plan;

  if (b.status !== 'confirmed') return <div><Title>Booking cancelled</Title><p>This booking is cancelled, so no payment is due.</p></div>;

  if (result) {
    const ok = result.status === 'success' || result.status === 'pending';
    return (
      <div className="mx-auto max-w-lg text-center">
        <div className={`card space-y-3 ${ok ? '' : 'border-red-400'}`}>
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl ${ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{ok ? '✓' : '✕'}</div>
          <h1 className="text-2xl font-bold">{result.status === 'success' ? 'Payment successful' : result.status === 'pending' ? 'Reserved: pay at hotel' : 'Payment failed'}</h1>
          <p className="text-ink-muted">
            {result.status === 'success' && `${fmt(result.amount)} received via ${result.method}. Transaction ${result.txn}.`}
            {result.status === 'pending' && `Please pay ${fmt(result.amount)} at the front desk on arrival.`}
            {result.status === 'failed' && `Your ${result.method} payment of ${fmt(result.amount)} was declined (simulated). You were not charged.`}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {result.status === 'failed' && <button className="btn-primary" onClick={() => { setResult(null); setFail(false); }}>Try again</button>}
            {result.status !== 'failed' && <Link to={`/receipt/${b.ref}/${result.id}`} className="btn-primary">{result.status === 'success' ? 'View receipt' : 'View reservation slip'}</Link>}
            <Link to={`/confirmation/${b.ref}`} className="btn-outline">Back to booking</Link>
          </div>
        </div>
      </div>
    );
  }

  const submit = () => {
    setErr('');
    if (method === 'Card' && (card.num.replace(/\s/g, '').length < 12 || !card.exp || card.cvv.length < 3)) return setErr('Fill in the demo card fields (any digits).');
    setBusy(true);
    setTimeout(() => {
      const status: Payment['status'] = method === 'Pay at hotel' ? 'pending' : fail ? 'failed' : 'success';
      setResult(recordPayment({ ref: b.ref, method, kind, amount, status }));
      setBusy(false);
      setCard({ num: '', exp: '', cvv: '' }); // nothing is stored
    }, 700);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Title sub="Simulated checkout styled for Paystack, Flutterwave or Monnify. No real money moves.">Pay for booking {b.ref}</Title>
      <div className="grid gap-6 md:grid-cols-5">
        <div className="card space-y-4 md:col-span-3">
          {isFirst ? (
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="label">How much to pay now</legend>
              {([['deposit', `Deposit (${SETTINGS.depositPct}%)`, deposit], ['full', 'Pay in full', total]] as const).map(([k, l, v]) => (
                <label key={k} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${plan === k ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                  <input type="radio" name="plan" checked={plan === k} onChange={() => setPlan(k)} /><span>{l}<b className="block">{fmt(v)}</b></span>
                </label>
              ))}
            </fieldset>
          ) : <Notice kind="info">Already paid {fmt(paid)}. Outstanding balance: {fmt(due)}.</Notice>}

          <div role="tablist" className="flex flex-wrap gap-2">
            {METHODS.map((m) => <button key={m} role="tab" aria-selected={method === m} onClick={() => setMethod(m)} className={`rounded-full border-2 px-4 py-2 text-sm font-semibold ${method === m ? 'border-brand bg-brand text-white dark:text-cream' : 'border-line'}`}>{m}</button>)}
          </div>

          {method === 'Card' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Notice kind="info">Demo only. Enter any digits (e.g. 4084 0840 8408 4081). Nothing is stored or sent. Never type a real card number.</Notice>
              <div className="sm:col-span-2"><label className="label" htmlFor="c-n">Card number</label><input id="c-n" className="input" inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" value={card.num} onChange={(e) => setCard({ ...card, num: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })} /></div>
              <div><label className="label" htmlFor="c-e">Expiry</label><input id="c-e" className="input" autoComplete="off" placeholder="MM/YY" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.slice(0, 5) })} /></div>
              <div><label className="label" htmlFor="c-v">CVV</label><input id="c-v" className="input" inputMode="numeric" autoComplete="off" placeholder="123" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></div>
            </div>
          )}
          {method === 'Bank transfer' && (
            <div className="rounded-xl border border-line p-4 text-sm">
              <p>Transfer exactly <b>{fmt(amount)}</b> to this one-time demo account:</p>
              <p className="mt-2">Bank: <b>Demo Bank</b><br />Account number: <b>0123456789</b><br />Account name: <b>Baqsom Hotel / {b.ref}</b></p>
              <p className="mt-2 text-ink-muted">Then tap "I have sent the money".</p>
            </div>
          )}
          {method === 'USSD' && (
            <div className="rounded-xl border border-line p-4 text-sm">
              <p>Dial this code on your phone (demo, does nothing):</p>
              <p className="my-2 text-2xl font-bold text-brand">*737*000*{Math.round(amount)}#</p>
              <p className="text-ink-muted">Then tap "I have dialled the code".</p>
            </div>
          )}
          {method === 'QR' && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-line p-4 text-sm">
              <div className="rounded-lg bg-white p-3"><QRCodeSVG value={`BAQSOM-DEMO-PAY:${b.ref}:${amount}`} size={140} /></div>
              <p className="text-ink-muted">Scan with your banking app (demo). Then tap "I have scanned".</p>
            </div>
          )}
          {method === 'Pay at hotel' && <Notice kind="info">Your room is held. Pay {fmt(amount)} at reception on arrival. Cash, POS and transfer are accepted.</Notice>}

          <label className="flex min-h-[48px] items-center gap-3 rounded-xl bg-gold-soft px-3 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={fail} onChange={(e) => setFail(e.target.checked)} />Simulate failure (demo toggle)
          </label>
          {err && <Notice kind="error">{err}</Notice>}
          <button className="btn-primary w-full" disabled={busy || due === 0} onClick={submit}>
            {busy ? 'Processing…' : method === 'Pay at hotel' ? 'Reserve, pay at hotel' : method === 'Card' ? `Pay ${fmt(amount)}` : `I have completed the ${method.toLowerCase()} step`}
          </button>
          {due === 0 && <p className="text-sm text-green-700">Fully paid. Thank you.</p>}
        </div>
        <aside className="card md:col-span-2"><h3 className="mb-2 font-bold text-brand">Order summary</h3><Breakdown p={bookingTotal(b)} />
          <p className="mt-3 text-sm">Paid: {fmt(paid)} · Due: <b>{fmt(due)}</b></p></aside>
      </div>
    </div>
  );
}

export function Receipt() {
  const { ref, pid } = useParams();
  const { bookings, payments } = useStore();
  const b = bookings.find((x) => x.ref === ref);
  const p = payments.find((x) => x.id === pid);
  if (!b || !p) return <div><Title>Receipt not found</Title><Link to="/manage" className="btn-primary">Find a booking</Link></div>;
  const price = bookingTotal(b);
  return (
    <div className="mx-auto max-w-2xl">
      <div className="card space-y-4 bg-white text-black print:border-0 print:shadow-none" style={{ colorScheme: 'light' }}>
        <div className="flex items-start justify-between"><Logo /><div className="text-right text-sm"><p className="font-bold">{p.status === 'pending' ? 'RESERVATION SLIP' : p.kind === 'refund' ? 'REFUND RECEIPT' : 'RECEIPT'}</p><p>{p.id}</p><p>{fmtTime(p.at)}</p></div></div>
        <p className="text-xs">{SETTINGS.address}</p>
        <div className="text-sm"><p><b>{b.guestName}</b> · {b.phone}</p><p>Booking {b.ref}: {typeOf(b.typeId).name}, {fmtDate(b.checkIn)} to {fmtDate(b.checkOut)}</p></div>
        <div className="text-sm text-black [&_*]:!text-black"><Breakdown p={price} /></div>
        <div className="rounded-lg bg-gray-100 p-3 text-sm">
          <p>Payment ({p.kind}) via {p.method}: <b>{fmt(p.amount)}</b> {p.status === 'pending' && '(due at hotel)'}</p>
          <p>Transaction: {p.txn}</p>
          <p>Total paid to date: {fmt(paidOf(payments, b.ref))} of {fmt(price.total)}</p>
          <p className="mt-1 text-xs">Includes VAT of {fmt(price.vat)} ({SETTINGS.vatPct}%) and service charge of {fmt(price.service)}. Demo receipt, not a tax document.</p>
        </div>
      </div>
      <div className="mt-4 flex gap-3 print:hidden"><button className="btn-primary" onClick={() => window.print()}>Print receipt</button><Link to={`/confirmation/${b.ref}`} className="btn-outline">Back to booking</Link></div>
    </div>
  );
}

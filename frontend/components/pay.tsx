'use client'
import { useState } from 'react'
import { api } from '@/lib/client'
import { inr } from '@/lib/format'
import { Dialog, Note, useAction, useMe } from './ui'
export type Order = { paymentId: string; provider: string; keyId: string; orderId: string; amountPaise: number }
const load = () => new Promise<void>((ok, no) => { if ((window as any).Razorpay) return ok(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => ok(); s.onerror = no; document.head.append(s) })
/* Whatever the checkout window says, the page shows only what our server confirms with the gateway. */
export function usePay(onPaid: () => void) {
  const { me } = useMe(), a = useAction(), [failed, setFailed] = useState(false), [test, setTest] = useState<Order>(), confirm = async (o: Order, id: string) => { const r = await a.run(() => api('POST', `/payments/${o.paymentId}/confirm`, { providerPaymentId: id })); if (r?.status === 'PAID') onPaid(); else setFailed(true) }
  const start = async (make: () => Promise<Order>) => { const o = await a.run(make); if (!o) return; if (o.provider === 'mock') return setTest(o); await a.run(async () => { await load(); new (window as any).Razorpay({ key: o.keyId, order_id: o.orderId, amount: o.amountPaise, currency: 'INR', name: 'Hello Kakinada', prefill: { name: me?.name, contact: me?.mobile, email: me?.email ?? undefined }, theme: { color: '#0a66ab' }, handler: (r: any) => confirm(o, r.razorpay_payment_id) }).open() }) }
  return { start, busy: a.busy, ui: <>{a.error && <Note kind="error">{a.error.message}</Note>}{failed && <Note kind="error">The payment did not go through. No money was taken. You can try again.</Note>}{test && <Dialog title="Test payment" onClose={() => setTest(undefined)}><p className="mb-4">This stands in for the payment gateway during development. No money moves.</p><p className="mb-4 text-[1.5rem] font-bold">{inr(test.amountPaise)}</p><div className="flex gap-3">{[true, false].map((ok) => <button key={String(ok)} className={`btn ${ok ? '' : 'btn-line'}`} onClick={async () => { const o = test; setTest(undefined); setFailed(false); const r = await a.run(() => api('POST', `/dev/pay/${o.paymentId}`, { ok })); if (r && ok) await confirm(o, r.providerPaymentId); else setFailed(true) }}>{ok ? 'Pay' : 'Fail the payment'}</button>)}</div></Dialog>}</> }
}

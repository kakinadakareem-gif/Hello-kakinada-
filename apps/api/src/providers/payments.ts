import { randomBytes } from 'node:crypto'
import { env } from '../config.ts'
import { hmac, safeEqual } from '../lib/crypto.ts'
export type ProviderPayment = { id: string; orderId: string; amountPaise: number; currency: string; status: 'captured' | 'failed' | 'pending'; reason?: string }
export interface PaymentProvider {
  name: string; keyId: string
  createOrder(amountPaise: number, receipt: string): Promise<string>
  fetchPayment(id: string): Promise<ProviderPayment>
  refund(paymentId: string, amountPaise: number, key: string): Promise<{ id: string; status: string }>
  verifyWebhook(raw: Buffer, signature: string): boolean
}
const auth = () => 'Basic ' + Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64')
async function rz(path: string, body?: object): Promise<any> {
  const r = await fetch('https://api.razorpay.com/v1' + path, { method: body ? 'POST' : 'GET', headers: { authorization: auth(), 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000) })
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Razorpay: ${j.error?.description ?? r.status}`)
  return j
}
const razorpay: PaymentProvider = {
  name: 'razorpay', keyId: env.RAZORPAY_KEY_ID,
  createOrder: async (amount, receipt) => (await rz('/orders', { amount, currency: 'INR', receipt })).id,
  fetchPayment: async (id) => { const p = await rz(`/payments/${encodeURIComponent(id)}`); return { id: p.id, orderId: p.order_id, amountPaise: p.amount, currency: p.currency, status: p.status === 'captured' ? 'captured' : p.status === 'failed' ? 'failed' : 'pending', reason: p.error_description } },
  refund: async (id, amount, key) => { const r = await rz(`/payments/${encodeURIComponent(id)}/refund`, { amount, notes: { key } }); return { id: r.id, status: r.status } },
  verifyWebhook: (raw, sig) => safeEqual(hmac(raw, env.RAZORPAY_WEBHOOK_SECRET), sig),
}
/* Development stand-in. It signs and verifies exactly like the real one, so the same code path is exercised. */
const id = (p: string) => p + randomBytes(7).toString('hex')
export const mockPayments = new Map<string, ProviderPayment>()
export const MOCK_SECRET = 'mock-webhook-secret'
const orders = new Map<string, number>()
export const mockPay = (orderId: string, amountPaise: number, ok = true) => { const p: ProviderPayment = { id: id('pay_mock'), orderId, amountPaise, currency: 'INR', status: ok ? 'captured' : 'failed', reason: ok ? undefined : 'Card declined (test)' }; mockPayments.set(p.id, p); return p }
const mock: PaymentProvider = {
  name: 'mock', keyId: 'mock',
  createOrder: async (a) => { const o = id('order_mock'); orders.set(o, a); return o },
  fetchPayment: async (i) => { const p = mockPayments.get(i); if (!p) throw new Error('Unknown payment'); return p },
  refund: async () => ({ id: id('rfnd_mock'), status: 'processed' }),
  verifyWebhook: (raw, sig) => safeEqual(hmac(raw, MOCK_SECRET), sig),
}
export const payments: PaymentProvider | null = env.PAYMENT_PROVIDER === 'razorpay' ? razorpay : env.PAYMENT_PROVIDER === 'mock' ? mock : null

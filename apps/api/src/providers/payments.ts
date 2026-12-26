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
  /* Used to settle what a missed webhook left open. */
  orderPayments(orderId: string): Promise<ProviderPayment[]>
  refunds(paymentId: string): Promise<{ id: string; status: string; key?: string }[]>
  check(): Promise<string>
}
const auth = () => 'Basic ' + Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64')
async function rz(path: string, body?: object): Promise<any> {
  const r = await fetch(env.RAZORPAY_API + path, { method: body ? 'POST' : 'GET', headers: { authorization: auth(), 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000) })
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Razorpay: ${j.error?.description ?? r.status}`)
  return j
}
/* A payment that was authorised but not captured is money the customer sees as taken and we never receive. Capture it. */
const toPayment = async (p: any): Promise<ProviderPayment> => {
  if (p.status === 'authorized') try { p = await rz(`/payments/${encodeURIComponent(p.id)}/capture`, { amount: p.amount, currency: p.currency }) } catch { p = await rz(`/payments/${encodeURIComponent(p.id)}`) }
  return { id: p.id, orderId: p.order_id, amountPaise: p.amount, currency: p.currency, status: ['captured', 'refunded'].includes(p.status) ? 'captured' : p.status === 'failed' ? 'failed' : 'pending', reason: p.error_description }
}
const razorpay: PaymentProvider = {
  name: 'razorpay', keyId: env.RAZORPAY_KEY_ID,
  createOrder: async (amount, receipt) => (await rz('/orders', { amount, currency: 'INR', receipt })).id,
  fetchPayment: async (id) => toPayment(await rz(`/payments/${encodeURIComponent(id)}`)),
  orderPayments: async (id) => Promise.all((await rz(`/orders/${encodeURIComponent(id)}/payments`)).items.map(toPayment)),
  refunds: async (id) => (await rz(`/payments/${encodeURIComponent(id)}/refunds`)).items.map((r: any) => ({ id: r.id, status: r.status, key: r.notes?.key })),
  check: async () => { await rz('/orders?count=1'); return env.RAZORPAY_KEY_ID.startsWith('rzp_live_') ? 'Connected with live keys' : 'Connected with TEST keys: no real money moves' },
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
  orderPayments: async (o) => [...mockPayments.values()].filter((p) => p.orderId === o),
  refunds: async () => [],
  check: async () => 'Stand-in for development. No real money moves',
  fetchPayment: async (i) => { const p = mockPayments.get(i); if (!p) throw new Error('Unknown payment'); return p },
  refund: async () => ({ id: id('rfnd_mock'), status: 'processed' }),
  verifyWebhook: (raw, sig) => safeEqual(hmac(raw, MOCK_SECRET), sig),
}
export const payments: PaymentProvider | null = env.PAYMENT_PROVIDER === 'razorpay' ? razorpay : env.PAYMENT_PROVIDER === 'mock' ? mock : null

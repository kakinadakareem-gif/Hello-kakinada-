'use client'
import Link from 'next/link'
import { UnusedPlaces } from '@/components/work'
import { Loading, Note, useLoad } from '@/components/ui'
import { date, inr } from '@/lib/format'
const PS: any = { CREATED: 'Not completed', PAID: 'Paid', FAILED: 'Failed', REFUND_PENDING: 'Refund in progress', REFUNDED: 'Refunded', PARTIALLY_REFUNDED: 'Partly refunded' }
export default function P() { const l = useLoad<any>('/me/payments?limit=100'); if (l.error) return <Note kind="error">{l.error}</Note>; if (!l.data) return <Loading />; return <><h1>Payments</h1><UnusedPlaces />{!l.data.total && <p className="mt-5">You have not paid for anything yet. <Link className="link" href="/plans/">See plans</Link></p>}{l.data.items.map((p: any) => <article key={p.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line py-4"><div><h2 className="text-[1.1rem]">{p.item ?? 'Order on the old website'}</h2><p className="text-soft">{date(p.createdAt)}. {PS[p.status]}.{p.status === 'PAID' && p.endsAt && ` Runs until ${date(p.endsAt)}.`}</p></div><div className="text-right"><p className="font-bold">{inr(p.amountPaise)}</p>{p.receiptNo && <Link className="link" href={`/dashboard/payments/${p.id}/`}>Receipt</Link>}</div></article>)}</> }

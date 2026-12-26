'use client'
import { useState } from 'react'
import { BookAd } from '@/components/plans'
import { Loading, Note, useLoad } from '@/components/ui'
import { date } from '@/lib/format'
const S: any = { PENDING: 'Waiting for approval', APPROVED: 'Approved', REJECTED: 'Not approved', PAUSED: 'Paused', ENDED: 'Ended' }
export default function P() { const l = useLoad<any[]>('/me/ads'), [ok, setOk] = useState(false); return <><h1>Ads</h1>{ok && <Note kind="ok">Payment received. Your ad starts once staff approve it.</Note>}{l.error ? <Note kind="error">{l.error}</Note> : !l.data ? <Loading /> : l.data.map((a) => <article key={a.id} className="flex gap-4 border-b border-line py-4"><img src={a.imageUrl} alt="" className="h-[70px] w-[110px] object-cover" /><div><h2 className="text-[1.1rem]">{a.title}</h2><p className="text-soft">{a.package.name}. {date(a.startsAt)} to {date(a.endsAt)}. {a.paidAt ? S[a.status] : 'Not paid'}.</p><p>{a.impressions} views, {a.clicks} taps</p>{a.reason && <p>{a.reason}</p>}</div></article>)}<h2 className="mb-4 mt-10">Book an ad</h2><BookAd onBooked={() => { setOk(true); l.reload(); scrollTo(0, 0) }} /></> }

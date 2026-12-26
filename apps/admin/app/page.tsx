'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Head } from '@/components/kit'
import { Loading, Note, useLoad } from '@/components/ui'
import { inr } from '@/lib/format'
const N = ({ rows }: { rows: [string, any, string?][] }) => <dl>{rows.map(([k, v, h]) => <div key={k} className="flex justify-between gap-4 border-b border-line pb-1 pt-2"><dt>{h ? <Link className="link" href={h}>{k}</Link> : k}</dt><dd className="font-bold">{typeof v === 'number' ? v.toLocaleString('en-IN') : v}</dd></div>)}</dl>
export default function P() {
  const [days, setDays] = useState(30), { data: d, error } = useLoad<any>(`/admin/overview?days=${days}`); if (error) return <Note kind="error">{error}</Note>; if (!d) return <Loading />
  const L = d.listings, todo = [['Listings waiting for approval', L.PENDING ?? 0, '/listings'], ['Reviews to check', d.pendingReviews, '/reviews'], ['Open reports', d.openReports, '/reviews'], ['Background jobs that failed', d.failedJobs, '/settings']] as [string, number, string][], top = Math.max(1, ...d.leads.daily.map((x: any) => x.count))
  return <><Head title="Overview"><label className="flex items-center gap-2">Period<select className="field w-auto!" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [365, 'Last year']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label></Head>
    <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-3"><section><h2>To do now</h2><N rows={todo} /></section><section><h2>In this period</h2><N rows={[['New users', d.newUsers], ['Payments received', d.payments.count], ['Money received', inr(d.payments.paidPaise)], ['Refunded', inr(d.payments.refundedPaise)], ['Enquiries and contacts', d.leads.total], ['People who opened a listing', d.listingVisitors], ['Website visitors', 'Not connected']]} /></section>
      <section><h2>Right now</h2><N rows={[['Users', d.users], ['Live listings', L.PUBLISHED ?? 0], ['Not approved', L.REJECTED ?? 0], ['Expired listings', L.EXPIRED ?? 0], ['Active plans', d.subscriptions.active], ['Expired plans', d.subscriptions.expired], ['Campaigns running', d.campaigns.RUNNING ?? 0]]} /></section>
      <section className="md:col-span-2"><h2>Enquiries by day</h2>{d.leads.daily.length ? <><div className="mt-3 flex h-[160px] items-end gap-[2px] border-b border-ink" role="img" aria-label={`Enquiries by day, highest ${top}`}>{Array.from({ length: Math.min(days, 90) }, (_, i) => { const k = new Date(Date.now() - (Math.min(days, 90) - 1 - i) * 864e5).toISOString().slice(0, 10), n = d.leads.daily.find((x: any) => x.date === k)?.count ?? 0; return <div key={k} title={`${k}: ${n}`} className="flex-1 bg-sea" style={{ height: `${(n / top) * 100}%` }} /> })}</div><p className="mt-1 text-soft">Highest day: {top}. {days > 90 ? 'Showing the last 90 days.' : ''}</p></> : <p className="py-4 text-soft">No enquiries in this period.</p>}</section>
      <section><h2>Users by profile</h2><N rows={d.usersByProfile.map((x: any) => [x.name, x.count])} /></section></div>
    <p className="mt-8 max-w-[75ch] text-soft">All figures come from the Hello Kakinada database. Website visitors need an analytics account, so no number is shown until one is connected.</p></>
}

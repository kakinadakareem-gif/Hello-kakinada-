import Link from 'next/link'
import { date } from '@/lib/format'
import { get } from '@/lib/server'
export const metadata = { title: 'Local news and guides', alternates: { canonical: '/blogs/' } }
export default async function P() { const p = (await get<any[]>('/content?kind=post')) ?? []; return <div className="wrap py-8"><h1>Local news and guides</h1>{p.length ? p.map((x) => <article key={x.slug} className="max-w-[70ch] border-b border-line py-4"><h2><Link className="hover:text-sea hover:underline" href={`/${x.slug}/`}>{x.title}</Link></h2><p className="text-soft">{date(x.publishedAt)}</p>{x.excerpt && <p>{x.excerpt}</p>}</article>) : <p className="mt-4">No articles have been published yet.</p>}</div> }

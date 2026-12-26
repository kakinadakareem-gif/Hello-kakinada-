import Link from 'next/link'
import { meta } from '@/lib/server'
export const metadata = { title: 'All categories', alternates: { canonical: '/categories/' } }
export default async function P() { const m = await meta(); return <div className="wrap py-8"><h1>All categories</h1><ul className="mt-6 gap-x-8 sm:columns-2 lg:columns-3">{m.categories.map((c) => <li key={c.id}><Link className="flex min-h-[44px] items-center justify-between border-b border-line font-semibold hover:text-sea" href={`/listing-category/${c.slug}/`}><span>{c.name}</span><span className="font-normal text-soft">{c.count}</span></Link></li>)}</ul></div> }

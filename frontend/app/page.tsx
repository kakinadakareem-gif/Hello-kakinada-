import Link from 'next/link'
import { BannerAd } from '@/components/ads'
import { ListingRow } from '@/components/listing-row'
import { SearchForm } from '@/components/search-form'
import { get, meta } from '@/lib/server'
import type { Listing, Paged } from '@/lib/types'
export const metadata = { alternates: { canonical: '/' } }
const Col = ({ title, href, more, items }: { title: string; href: string; more: string; items: Listing[] }) => <section className="min-w-0"><h2 className="border-b-[3px] border-ink pb-1">{title}</h2>{items.length ? items.map((l) => <ListingRow key={l.id} l={l} compact />) : <p className="py-4 text-soft">Nothing here yet.</p>}<Link href={href} className="link mt-3 inline-block font-semibold">{more}</Link></section>
export default async function Home() {
  const f = (q: string) => get<Paged<Listing>>(`/listings?${q}`), [m, jobs, rent, sale, rest] = await Promise.all([meta(), f('module=JOB&limit=6'), f('module=PROPERTY_RENT&limit=6'), f('module=PROPERTY_SALE&limit=6'), f('limit=8&module=BUSINESS')]), home = m.categories.filter((c) => c.showOnHome)
  return <>
    <section className="bg-sea py-8 text-white sm:py-12"><div className="wrap"><h1 className="mb-5 max-w-[20ch] text-white">What do you need in Kakinada today?</h1><SearchForm meta={m} big /><p className="mt-4">Have something to offer? <Link href="/submit-listing/" className="font-semibold underline underline-offset-4">Add a listing free</Link></p></div></section>
    <BannerAd />
    <div className="wrap grid gap-x-10 gap-y-10 py-10 md:grid-cols-2 lg:grid-cols-3"><Col title="Jobs" href="/jobs-in-kakinada/" more={`See all ${jobs!.total} jobs`} items={jobs!.items} /><Col title="For rent" href="/listing-category/rent/" more={`See all ${rent!.total} rentals`} items={rent!.items} /><Col title="Property for sale" href="/listing-category/real-estate/" more={`See all ${sale!.total} properties`} items={sale!.items} /></div>
    <section className="bg-salt py-10"><div className="wrap"><h2>Browse by category</h2><ul className="mt-4 columns-2 gap-x-8 sm:columns-3 lg:columns-4">{home.map((c) => <li key={c.id} className="break-inside-avoid"><Link href={c.slug === 'jobs' ? '/jobs-in-kakinada/' : `/listing-category/${c.slug}/`} className="flex min-h-[44px] items-center justify-between gap-2 border-b border-line py-1 font-semibold hover:text-sea"><span>{c.name}</span><span className="font-normal text-soft">{c.count}</span></Link></li>)}</ul><Link href="/categories/" className="link mt-4 inline-block font-semibold">All categories</Link></div></section>
    <section className="wrap py-10"><h2 className="border-b-[3px] border-ink pb-1">Shops and businesses</h2><div className="grid gap-x-10 md:grid-cols-2">{rest!.items.map((l) => <ListingRow key={l.id} l={l} />)}</div></section></>
}

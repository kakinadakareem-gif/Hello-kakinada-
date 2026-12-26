import { clean, Results } from '@/components/results'
import { SearchForm } from '@/components/search-form'
import { meta } from '@/lib/server'
export const metadata = { title: 'Search all listings', alternates: { canonical: '/search/' }, robots: { index: false, follow: true } }
export default async function P({ searchParams }: { searchParams: Promise<any> }) { const q = clean(await searchParams), m = await meta(); return <div className="wrap py-8"><h1 className="mb-5">{q.q ? `Results for “${q.q}”` : 'All listings'}</h1><SearchForm meta={m} q={q} /><div className="mt-8"><Results q={q} path="/search/" module={m.categories.find((c) => c.slug === q.category)?.module ?? q.module} /></div></div> }

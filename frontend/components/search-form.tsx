import type { Meta } from '@/lib/types'
/* A plain GET form: it works before any script has loaded, and every search has its own address. */
export function SearchForm({ meta, q = {}, action = '/search/', big }: { meta: Meta; q?: Record<string, string>; action?: string; big?: boolean }) {
  return <form action={action} role="search" className={`grid gap-2 sm:grid-cols-[1.6fr_1fr_1fr_auto] ${big ? 'text-ink' : ''}`}>
    <input className="field" name="q" type="search" defaultValue={q.q} placeholder="Job, shop, house or service" aria-label="What are you looking for?" />
    <select className="field" name="category" defaultValue={q.category ?? ''} aria-label="Category"><option value="">All categories</option>{meta.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
    <select className="field" name="location" defaultValue={q.location ?? ''} aria-label="Area"><option value="">All of Kakinada District</option>{meta.locations.filter((l) => l.type === 'MANDAL').map((m) => <optgroup key={m.id} label={m.name}><option value={m.slug}>All of {m.name}</option>{meta.locations.filter((x) => x.parentId === m.id).map((x) => <option key={x.id} value={x.slug}>{x.name}</option>)}</optgroup>)}</select>
    <button className={`btn ${big ? 'border-turmeric! bg-turmeric! text-ink!' : ''}`}>Search</button>
  </form>
}

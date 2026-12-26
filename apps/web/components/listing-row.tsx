import Link from 'next/link'
import type { Listing } from '@/lib/types'
import { ago, facts, lead } from '@/lib/format'
export function ListingRow({ l, compact }: { l: Listing; compact?: boolean }) {
  const f = lead(l), img = l.images[0]
  return <article className={`relative flex gap-4 border-b border-line py-4 ${l.featured ? 'border-l-[5px] border-l-turmeric pl-3' : ''}`}>
    {img && !compact && <img src={img.thumb} alt="" width={120} height={90} loading="lazy" className="h-[90px] w-[120px] shrink-0 rounded-[3px] object-cover" />}
    <div className="min-w-0 flex-1">
      <h3 className="break-words"><Link href={`/listing/${l.slug}/`} className="after:absolute after:inset-0 hover:text-sea hover:underline">{l.title}</Link></h3>
      {f && <p className="font-bold text-sea-deep">{f}</p>}
      <p className="text-soft">{[...facts(l), l.location?.name].filter(Boolean).join(', ')}</p>
      {!compact && <p className="mt-1 flex flex-wrap items-center gap-2 text-[.93rem] text-soft">{l.featured && <span className="tag bg-turmeric!">Featured</span>}{l.verified && <span className="tag bg-leaf! text-white!">Verified by staff</span>}{l.rating.count > 0 && <span>{l.rating.average.toFixed(1)} out of 5 ({l.rating.count})</span>}<span>Added {ago(l.publishedAt)}</span></p>}
    </div>
  </article>
}

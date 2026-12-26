'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Guard } from '@/components/guard'
import { useLoad } from '@/components/ui'
const AREA: Record<string, string> = { business: 'My business', jobs: 'Hiring', property: 'My properties' }
function Nav() { const p = usePathname(), d = useLoad<any>('/me/dashboard'), n = (x: number) => x > 0 && <span className="ml-2 rounded-full bg-turmeric px-2 text-[.85rem]">{x}</span>
  const L: [string, string, number?][] = [['/dashboard/', 'Overview'], ...(d.data?.areas ?? []).filter((a: any) => a.show).map((a: any) => [`/dashboard/${a.area}/`, AREA[a.area], a.waitingLeads] as [string, string, number]), ['/dashboard/listings/', 'All listings'], ['/dashboard/leads/', 'Enquiries'], ['/dashboard/messages/', 'Messages', d.data?.unreadMessages], ['/dashboard/reviews/', 'Reviews'], ['/dashboard/payments/', 'Payments'], ['/dashboard/ads/', 'Ads'], ['/dashboard/saved/', 'Saved'], ['/dashboard/alerts/', 'Alerts'], ['/dashboard/notifications/', 'Notifications'], ['/dashboard/settings/', 'Settings']]
  return <nav aria-label="My account" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:grid lg:content-start lg:px-0">{L.map(([h, t, c]) => <Link key={h} href={h} aria-current={p === h ? 'page' : undefined} className="whitespace-nowrap border-b-[3px] border-transparent px-3 py-2 font-semibold hover:text-sea aria-[current]:border-sea aria-[current]:text-sea lg:border-b-0 lg:border-l-[3px]">{t}{n(c ?? 0)}</Link>)}</nav> }
export default ({ children }: { children: React.ReactNode }) => <Guard><div className="wrap grid gap-8 py-8 lg:grid-cols-[200px_1fr]"><Nav /><div className="min-w-0">{children}</div></div></Guard>

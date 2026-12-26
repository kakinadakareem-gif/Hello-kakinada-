'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Guard } from '@/components/guard'
const L = [['/dashboard/', 'Overview'], ['/dashboard/listings/', 'My listings'], ['/dashboard/leads/', 'Enquiries'], ['/dashboard/payments/', 'Payments'], ['/dashboard/ads/', 'Ads'], ['/dashboard/saved/', 'Saved'], ['/dashboard/notifications/', 'Notifications'], ['/dashboard/settings/', 'Settings']]
export default function D({ children }: { children: React.ReactNode }) { const p = usePathname(); return <Guard><div className="wrap grid gap-8 py-8 lg:grid-cols-[200px_1fr]"><nav aria-label="My account" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:grid lg:content-start lg:px-0">{L.map(([h, t]) => <Link key={h} href={h} aria-current={p === h ? 'page' : undefined} className="whitespace-nowrap border-b-[3px] border-transparent px-3 py-2 font-semibold hover:text-sea aria-[current]:border-sea aria-[current]:text-sea lg:border-b-0 lg:border-l-[3px]">{t}</Link>)}</nav><div className="min-w-0">{children}</div></div></Guard> }

'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useMe } from './ui'
const L = [['/jobs-in-kakinada/', 'Jobs'], ['/listing-category/rent/', 'Rent'], ['/listing-category/real-estate/', 'Property'], ['/search/', 'All listings'], ['/plans/', 'Advertise'], ['/blogs/', 'Local news']]
export const Logo = ({ light }: { light?: boolean }) => <span className={`text-[1.5rem] font-extrabold leading-none [font-stretch:85%] ${light ? 'text-white' : 'text-sea'}`}>Hello Kakinada</span>
export function Header() {
  const { me } = useMe(), [open, set] = useState(false), p = usePathname(); useEffect(() => set(false), [p])
  return <header className="border-b-[3px] border-sea bg-white"><div className="wrap flex min-h-[64px] flex-wrap items-center gap-x-6 py-2">
    <Link href="/"><Logo /></Link>
    <button className="btn btn-line btn-sm ml-auto lg:hidden" aria-expanded={open} aria-controls="nav" onClick={() => set(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav id="nav" aria-label="Main" className={`${open ? 'grid' : 'hidden'} w-full gap-x-6 gap-y-1 py-2 lg:ml-auto lg:flex lg:w-auto lg:items-center lg:py-0`}>
      {L.map(([h, t]) => <Link key={h} href={h} aria-current={p === h ? 'page' : undefined} className="py-2 font-semibold aria-[current]:text-sea aria-[current]:underline hover:text-sea">{t}</Link>)}
      {me ? <Link href="/dashboard/" className="py-2 font-semibold hover:text-sea">My account{me.unread > 0 && <span className="ml-1 rounded-full bg-turmeric px-2 text-[.85rem]" aria-label={`${me.unread} unread`}>{me.unread}</span>}</Link> : me === null && <Link href="/login/" className="py-2 font-semibold hover:text-sea">Sign in</Link>}
      <Link href="/submit-listing/" className="btn btn-sm">Add a listing</Link></nav></div></header>
}

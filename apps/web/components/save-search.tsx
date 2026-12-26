'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { api } from '@/lib/client'
import { Note, useAction, useMe } from './ui'
export function SaveSearch({ params, name }: { params: Record<string, string>; name: string }) { const { me } = useMe(), a = useAction(), [ok, setOk] = useState(false), router = useRouter(), path = usePathname(); const { page, sort, owner, ...p } = params; if (!Object.values(p).some(Boolean)) return null
  if (ok) return <Note kind="ok">Saved. We will tell you about new ones. <Link className="link" href="/dashboard/alerts/">My alerts</Link></Note>
  return <div>{a.error && <Note kind="error">{a.error.message}</Note>}<button className="link py-2 font-semibold" disabled={a.busy} onClick={async () => { if (!me) return router.push(`/login/?next=${encodeURIComponent(path + location.search)}`); if (await a.run(() => api('POST', '/me/searches', { name, params: { ...p, ...(p.bedrooms && { bedrooms: Number(p.bedrooms) }), ...(p.minPrice && { minPrice: Number(p.minPrice) }), ...(p.maxPrice && { maxPrice: Number(p.maxPrice) }) } }))) setOk(true) }}>Tell me about new ones</button></div> }

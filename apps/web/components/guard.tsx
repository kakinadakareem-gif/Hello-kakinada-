'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { Loading, useMe } from './ui'
export function Guard({ children }: { children: ReactNode }) { const { me } = useMe(), r = useRouter(), p = usePathname(); useEffect(() => { if (me === null) r.replace(`/login/?next=${encodeURIComponent(p + location.search)}`) }, [me, p, r]); return me ? <>{children}</> : <div className="wrap"><Loading /></div> }

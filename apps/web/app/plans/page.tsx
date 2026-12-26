import { Suspense } from 'react'
import { Plans } from '@/components/plans'
import { get } from '@/lib/server'
export const metadata = { title: 'Listing plans and advertising', alternates: { canonical: '/plans/' } }
export default async function P() { const p = (await get<any>('/plans', 0))!; return <div className="wrap py-8"><h1>Listing plans and advertising</h1><p className="mt-2 max-w-[60ch]">Listing is free. A paid plan adds photos and puts you higher in your category.</p><Suspense><Plans {...p} /></Suspense></div> }

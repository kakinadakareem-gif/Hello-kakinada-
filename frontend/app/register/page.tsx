import { Suspense } from 'react'
import { Register } from '@/components/auth-forms'
import { meta } from '@/lib/server'
export const metadata = { title: 'Create an account', robots: { index: false } }
export default async function P() { return <Suspense><Register meta={await meta()} /></Suspense> }

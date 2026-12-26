import { Suspense } from 'react'
import { Login } from '@/components/auth-forms'
export const metadata = { title: 'Sign in', robots: { index: false } }
export default () => <Suspense><Login /></Suspense>

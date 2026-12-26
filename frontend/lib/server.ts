import 'server-only'
import { cache } from 'react'
import type { Meta } from './types'
const API = process.env.API_INTERNAL_URL ?? 'http://127.0.0.1:4000'
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
/* null means "not found". Any other failure is thrown, so an outage never looks like a missing page to Google. */
export async function get<T>(path: string, revalidate = 60): Promise<T | null> { const r = await fetch(`${API}/v1${path}`, { next: { revalidate } }); if (r.status === 404) return null; if (!r.ok) throw new Error(`API ${r.status} for ${path}`); return r.json() }
export const meta = cache(() => get<Meta>('/meta', 60) as Promise<Meta>)

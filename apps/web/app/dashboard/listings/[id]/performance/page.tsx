'use client'
import Link from 'next/link'
import { use } from 'react'
import { Performance } from '@/components/work'
import { Loading, Note, useLoad } from '@/components/ui'
export default function P({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params), l = useLoad<any>(`/me/listings/${id}`); if (l.error) return <Note kind="error">{l.error}</Note>; if (!l.data) return <Loading />; return <><h1>{l.data.title}</h1><p className="mt-2 flex flex-wrap gap-5">{l.data.status === 'PUBLISHED' && <Link className="link" href={`/listing/${l.data.slug}/`}>See it on the site</Link>}<Link className="link" href={`/dashboard/listings/${id}/`}>Edit</Link></p><Performance path={`/me/listings/${id}/performance`} /></> }

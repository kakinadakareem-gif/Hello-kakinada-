'use client'
import { useParams } from 'next/navigation'
import { ListingForm } from '@/components/listing-form'
import { Loading, Note, useLoad } from '@/components/ui'
export default function P() { const { id } = useParams(), l = useLoad<any>(`/me/listings/${id}`), m = useLoad<any>('/meta'); if (l.error) return <Note kind="error">{l.error}</Note>; if (!l.data || !m.data) return <Loading />; return <><h1 className="mb-4">Edit listing</h1>{l.data.statusReason && l.data.status !== 'PUBLISHED' && <Note>{l.data.statusReason}</Note>}<ListingForm meta={m.data} initial={l.data} /></> }

'use client'
import Link from 'next/link'
import { ListingRow } from '@/components/listing-row'
import { Loading, Note, useLoad } from '@/components/ui'
export default function P() { const l = useLoad<any[]>('/me/favourites'); return <><h1>Saved</h1>{l.error ? <Note kind="error">{l.error}</Note> : !l.data ? <Loading /> : l.data.length ? l.data.map((x) => <ListingRow key={x.id} l={x} />) : <p className="mt-5">Choose “Save for later” on any listing to keep it here. <Link className="link" href="/search/">Browse listings</Link></p>}</> }

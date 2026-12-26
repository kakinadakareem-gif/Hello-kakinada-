import { Guard } from '@/components/guard'
import { ListingForm } from '@/components/listing-form'
import { meta } from '@/lib/server'
export const metadata = { title: 'Add a listing', robots: { index: false } }
export default async function P({ searchParams }: { searchParams: Promise<any> }) { const m = await meta(), { category } = await searchParams; return <Guard><div className="wrap py-8"><h1 className="mb-6">Add a listing</h1><ListingForm meta={m} category={category} /></div></Guard> }

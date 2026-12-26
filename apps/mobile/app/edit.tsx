import { useLocalSearchParams } from 'expo-router'
import { ListingForm } from '@/components/listing-form'
import { Need } from '@/components/need'
import { Wait } from '@/components/ui'
import { useLoad } from '@/lib/state'
function E() { const { id } = useLocalSearchParams<{ id: string }>(), l = useLoad(`/me/listings/${id}`); return l.data ? <ListingForm initial={l.data} /> : <Wait error={l.error} retry={l.reload} /> }
export default () => <Need why="Sign in to edit your listing."><E /></Need>

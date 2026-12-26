import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import { Need } from '@/components/need'
import { ListingRow } from '@/components/row'
import { Page, T, Wait } from '@/components/ui'
import { useLoad } from '@/lib/state'
function S() { const l = useLoad<any[]>('/me/favourites'); useFocusEffect(useCallback(() => { l.reload() }, [l.reload])); return l.data ? <Page>{l.data.length ? l.data.map((x) => <ListingRow key={x.id} l={x} />) : <T>Choose “Save for later” on any listing to keep it here.</T>}</Page> : <Wait error={l.error} retry={l.reload} /> }
export default () => <Need why="Sign in to keep listings for later."><S /></Need>

import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { ListingRow } from '@/components/row'
import { Btn, C, Input, Link, Note, T } from '@/components/ui'
import { Banner } from '@/components/banner'
import { useApp, useLoad } from '@/lib/state'
export default function Home() {
  const { meta, metaError, loadMeta } = useApp(), r = useRouter(), [q, setQ] = useState(''), jobs = useLoad('/listings?module=JOB&limit=5'), rent = useLoad('/listings?module=PROPERTY_RENT&limit=5'), sale = useLoad('/listings?module=PROPERTY_SALE&limit=3'), go = (p: any) => r.push({ pathname: '/search', params: { q: '', category: '', module: '', ...p, t: Date.now() } }), all = () => { loadMeta(); jobs.reload(); rent.reload(); sale.reload() }, err = metaError ?? jobs.error
  return <ScrollView style={{ backgroundColor: '#fff' }} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={jobs.loading && !!jobs.data} onRefresh={all} />}>
    <View style={{ backgroundColor: C.sea, padding: 16, paddingBottom: 20, gap: 12 }}><T v="h1" c="#fff">What do you need in Kakinada today?</T><View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}><View style={{ flex: 1, marginTop: -26 }}><Input label=" " accessibilityLabel="What are you looking for?" placeholder="Job, shop, house or service" value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={() => go({ q })} /></View><Btn label="Search" onPress={() => go({ q })} style={{ backgroundColor: C.deep, borderColor: '#fff' }} /></View></View>
    {meta?.site.notice ? <View style={{ backgroundColor: C.turmeric, padding: 12 }}><T b v="s">{meta.site.notice}</T></View> : null}
    <Banner /><View style={{ padding: 16, gap: 24 }}>{jobs.old && <Note>No connection. These are the last listings this phone loaded.</Note>}{err && <><Note kind="error">{err}</Note><Btn label="Try again" onPress={all} /></>}
      {([['Jobs', jobs, 'JOB'], ['For rent', rent, 'PROPERTY_RENT'], ['Property for sale', sale, 'PROPERTY_SALE']] as const).map(([t, l, m]) => l.data?.items.length > 0 && <View key={m}><View style={{ borderBottomWidth: 3, borderColor: C.ink }}><T v="h2">{t}</T></View>{l.data.items.map((x: any) => <ListingRow key={x.id} l={x} />)}<Link label={`See all ${l.data.total}`} onPress={() => go({ module: m })} /></View>)}
      {meta && <View><T v="h2">Browse by category</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>{meta.categories.filter((c: any) => c.showOnHome).map((c: any) => <Pressable key={c.id} accessibilityRole="button" onPress={() => go({ category: c.slug })} style={{ width: '47%', flexGrow: 1, minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line }}><T b style={{ flex: 1 }}>{c.name}</T><T c={C.soft}>{c.count}</T></Pressable>)}</View></View>}</View></ScrollView>
}

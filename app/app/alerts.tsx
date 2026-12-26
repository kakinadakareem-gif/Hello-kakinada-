import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { Need } from '@/components/need'
import { Check, Link, Note, Page, Rule, T, Wait } from '@/components/ui'
import { api } from '@/lib/api'
import { useAction, useLoad } from '@/lib/state'
function A() { const l = useLoad<any[]>('/me/searches'), a = useAction(), r = useRouter(); if (!l.data) return <Wait error={l.error} retry={l.reload} />; return <Page>{a.error && <Note kind="error">{a.error.message}</Note>}<T>We tell you when something new matches a search you saved.</T>{!l.data.length && <T>Nothing saved yet. Search for something, then choose “Tell me about new ones”.</T>}{l.data.map((s) => <Rule key={s.id}><T v="h3">{s.name}</T><Check label="Tell me" value={s.alert} onChange={(alert) => a.run(() => api('PATCH', `/me/searches/${s.id}`, { alert })).then(l.reload)} /><View style={{ flexDirection: 'row', gap: 24 }}><Link label="Search now" onPress={() => r.push({ pathname: '/search', params: { ...s.params, t: Date.now() } })} /><Link label="Remove" onPress={() => a.run(() => api('DELETE', `/me/searches/${s.id}`)).then(l.reload)} /></View></Rule>)}</Page> }
export default () => <Need why="Sign in to save searches."><A /></Need>

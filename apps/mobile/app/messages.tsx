import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback } from 'react'
import { Need } from '@/components/need'
import { C, Page, Rule, T, Wait } from '@/components/ui'
import { dateTime } from '@/lib/format'
import { useLoad } from '@/lib/state'
function M() { const l = useLoad<any[]>('/me/messages'), r = useRouter(); useFocusEffect(useCallback(() => { l.reload() }, [l.reload])); return !l.data ? <Wait error={l.error} retry={l.reload} /> : <Page>{l.data.length ? l.data.map((t) => <Rule key={t.userId} label={`${t.name}${t.unread ? `, ${t.unread} new` : ''}`} onPress={() => r.push(`/talk/${t.userId}`)}><T b>{t.name}{t.unread ? ` (${t.unread} new)` : ''}</T>{t.listing && <T v="s" c={C.soft}>{t.listing.title}</T>}<T numberOfLines={1}>{t.last.mine ? 'You: ' : ''}{t.last.body}</T><T v="s" c={C.soft}>{dateTime(t.last.at)}</T></Rule>) : <T>No messages yet. Choose “Write a message” on a listing to start one.</T>}</Page> }
export default () => <Need why="Sign in to see your messages."><M /></Need>

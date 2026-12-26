import { Need } from '@/components/need'
import { C, Link, Note, Page, Rule, T, Wait } from '@/components/ui'
import { api } from '@/lib/api'
import { dateTime } from '@/lib/format'
import { useAction, useLoad } from '@/lib/state'
const name = (u: string | null) => !u ? 'Unknown device' : /okhttp|Expo|CFNetwork|HelloKakinada/i.test(u) ? 'Hello Kakinada app' : /Android/.test(u) ? 'Android browser' : /iPhone|iPad/.test(u) ? 'iPhone or iPad browser' : 'Computer browser'
function D() { const l = useLoad<any[]>('/me/sessions'), a = useAction(); return !l.data ? <Wait error={l.error} retry={l.reload} /> : <Page>{a.error && <Note kind="error">{a.error.message}</Note>}{l.data.map((s) => <Rule key={s.id}><T b>{name(s.userAgent)}{s.current ? ' (this one)' : ''}</T><T v="s" c={C.soft}>Last used {dateTime(s.lastSeenAt)}</T>{!s.current && <Link label="Sign out" onPress={() => a.run(() => api('DELETE', `/me/sessions/${s.id}`)).then(l.reload)} />}</Rule>)}</Page> }
export default () => <Need why="Sign in to see your devices."><D /></Need>

import { Linking } from 'react-native'
import { Need } from '@/components/need'
import { C, Link, Page, Rule, T, Wait } from '@/components/ui'
import { WEB } from '@/lib/api'
import { date, inr } from '@/lib/format'
import { useLoad } from '@/lib/state'
const S: any = { CREATED: 'Not completed', PAID: 'Paid', FAILED: 'Failed', REFUND_PENDING: 'Refund in progress', REFUNDED: 'Refunded', PARTIALLY_REFUNDED: 'Partly refunded' }
/* Buying stays on the website until the owner has settled Apple and Google billing rules for listing upgrades. */
function P() { const l = useLoad('/me/payments?limit=100'); if (!l.data) return <Wait error={l.error} retry={l.reload} />; return <Page>{!l.data.total && <T>You have not paid for anything yet.</T>}{l.data.items.map((p: any) => <Rule key={p.id}><T b>{p.item}</T><T>{inr(p.amountPaise)}. {S[p.status]}.</T><T v="s" c={C.soft}>{date(p.createdAt)}{p.receiptNo ? `. Receipt ${p.receiptNo}` : ''}{p.endsAt && p.status === 'PAID' ? `. Until ${date(p.endsAt)}` : ''}</T></Rule>)}<Link label="See plans on the website" onPress={() => Linking.openURL(WEB + '/plans/')} /></Page> }
export default () => <Need why="Sign in to see your payments."><P /></Need>

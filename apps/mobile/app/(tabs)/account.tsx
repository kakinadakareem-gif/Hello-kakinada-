import { useRouter } from 'expo-router'
import { Linking } from 'react-native'
import { Need } from '@/components/need'
import { Btn, C, Page, Rule, T } from '@/components/ui'
import { WEB } from '@/lib/api'
import { useApp } from '@/lib/state'
export default function A() { const { me, signOut } = useApp(), r = useRouter(); return <Need why="Sign in to see your listings, enquiries and saved items."><Page><T v="h1">Hello, {me?.name?.split(' ')[0]}</T><T c={C.soft}>{me?.mobile}</T>{([['My listings', '/my-listings'], ['Enquiries', '/leads'], ['Saved', '/saved'], ['Notifications', '/notifications', me?.unread], ['Payments', '/payments'], ['WhatsApp messages', '/whatsapp'], ['Profile and security', '/profile']] as const).map(([t, h, n]) => <Rule key={h} label={n ? `${t}, ${n} new` : t} onPress={() => r.push(h as any)}><T b>{t}{n ? ` (${n})` : ''}</T></Rule>)}{([['Privacy policy', '/privacy-policy/'], ['Terms', '/terms-conditions/'], ['Contact us', '/support/']] as const).map(([t, h]) => <Rule key={h} label={t} onPress={() => Linking.openURL(WEB + h)}><T>{t}</T></Rule>)}<Btn kind="line" label="Sign out" onPress={signOut} /></Page></Need> }

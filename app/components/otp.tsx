import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { api } from '@/lib/api'
import { useAction } from '@/lib/state'
import { Btn, Input, Link, Note, T } from './ui'
export function MobileOtp({ purpose, onVerified }: { purpose: string; onVerified: (ticket: string, exists: boolean) => void }) {
  const [m, setM] = useState(''), [code, setCode] = useState(''), [ch, setCh] = useState<any>(), [wait, setWait] = useState(0), a = useAction(); useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait])
  const send = async () => { const r = await a.run(() => api('POST', '/auth/otp/request', { mobile: m, purpose })); if (r) { setCh(r); setCode(''); setWait(r.resendInSec) } }, err = a.error && <Note kind="error">{a.error.message}</Note>
  if (!ch) return <View style={{ gap: 14 }}>{err}<Input label="Mobile number" hint="We will send a 6-digit code by SMS." keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" value={m} onChangeText={setM} /><Btn label="Send code" busy={a.busy} onPress={send} /></View>
  return <View style={{ gap: 14 }}>{err}<T>Enter the code sent to {m}.</T>{ch.devCode && <Note>Development mode, no SMS sent. The code is {ch.devCode}</Note>}<Input label="6-digit code" keyboardType="number-pad" maxLength={6} autoComplete="sms-otp" textContentType="oneTimeCode" value={code} onChangeText={setCode} style={{ fontSize: 24, letterSpacing: 6 }} /><Btn label="Verify" busy={a.busy} onPress={async () => { const r = await a.run(() => api('POST', '/auth/otp/verify', { challengeId: ch.challengeId, code })); if (r) onVerified(r.ticket, r.accountExists) }} />{wait > 0 ? <T c="#4a6075">You can ask for a new code in {wait} seconds.</T> : <Link label="Send a new code" onPress={send} />}<Link label="Change number" onPress={() => setCh(undefined)} /></View>
}

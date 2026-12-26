import { useRouter } from 'expo-router'
import { useState } from 'react'
import { MobileOtp } from '@/components/otp'
import { Btn, Input, Note, Page } from '@/components/ui'
import { api } from '@/lib/api'
import { useAction } from '@/lib/state'
export default function Fg() { const [t, setT] = useState<string>(), [pw, setPw] = useState(''), [ok, setOk] = useState(false), a = useAction(), r = useRouter(); return <Page>{ok ? <><Note kind="ok">Your password is changed, and all devices are signed out.</Note><Btn label="Sign in" onPress={() => r.replace('/login')} /></> : !t ? <MobileOtp purpose="RESET_PASSWORD" onVerified={setT} /> : <>{a.error && <Note kind="error">{a.fields.password ?? a.error.message}</Note>}<Input label="New password" hint="At least 8 characters." secureTextEntry autoComplete="new-password" value={pw} onChangeText={setPw} /><Btn label="Save password" busy={a.busy} onPress={() => a.run(async () => { await api('POST', '/auth/password/reset', { ticket: t, password: pw }); setOk(true) })} /></>}</Page> }

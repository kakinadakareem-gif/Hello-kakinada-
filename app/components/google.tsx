import { useState } from 'react'
import { Platform } from 'react-native'
import { api } from '@/lib/api'
import { useAction } from '@/lib/state'
import { Btn, Note } from './ui'
/* Android only. Apple requires an equal, more private choice beside Google sign-in, so on iPhone people use their mobile number or password. */
const ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
export function GoogleButton({ onResult }: { onResult: (r: any) => void }) {
  const a = useAction(), [msg, setMsg] = useState(''); if (Platform.OS !== 'android' || !ID) return null
  return <>{(msg || a.error) && <Note kind="error">{msg || a.error!.message}</Note>}<Btn kind="line" label="Continue with Google" busy={a.busy} onPress={async () => {
    setMsg(''); let idToken: string | null = null
    try { const { GoogleSignin } = require('@react-native-google-signin/google-signin'); GoogleSignin.configure({ webClientId: ID }); await GoogleSignin.hasPlayServices(); const r = await GoogleSignin.signIn(); if (r.type !== 'success') return; idToken = r.data.idToken } catch { return setMsg('Google sign-in did not work on this phone. Use your mobile number instead.') }
    const x = await a.run(() => api('POST', '/auth/google', { idToken })); if (x) onResult(x)
  }} /></>
}

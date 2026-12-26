import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ApiFail, loadToken, setToken, whenExpired } from './api'
type S = { me: any; ready: boolean; meta: any; metaError?: string; loadMeta: () => void; refresh: () => Promise<void>; signedIn: (r: any) => Promise<void>; signOut: () => Promise<void> }
const Ctx = createContext<S>(null as any); export const useApp = () => useContext(Ctx)
export function AppState({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<any>(null), [ready, setReady] = useState(false), [meta, setMeta] = useState<any>(), [metaError, setErr] = useState<string>()
  const refresh = useCallback(async () => { try { setMe(await api('GET', '/me')) } catch (e) { if ((e as ApiFail).status === 401) setMe(null) } }, []), loadMeta = useCallback(() => { setErr(undefined); api('GET', '/meta').then(setMeta).catch((e) => setErr(e.message)) }, [])
  useEffect(() => { whenExpired(() => setMe(null)); loadMeta(); (async () => { if (await loadToken()) await refresh(); setReady(true) })() }, [refresh, loadMeta])
  return <Ctx.Provider value={{ me, ready, meta, metaError, loadMeta, refresh, signedIn: async (r) => { await setToken(r.token); setMe(r.user) }, signOut: async () => { await api('POST', '/auth/logout').catch(() => {}); await setToken(null); setMe(null) } }}>{children}</Ctx.Provider>
}
export function useLoad<T = any>(path: string | null) { const [data, set] = useState<T>(), [error, err] = useState<string>(), [loading, load] = useState(false), run = useCallback(async () => { if (!path) return; load(true); try { set(await api<T>('GET', path)); err(undefined) } catch (e: any) { err(e.message) } finally { load(false) } }, [path]); useEffect(() => { run() }, [run]); return { data, error, loading, reload: run } }
export function useAction() { const [busy, setBusy] = useState(false), [error, setError] = useState<ApiFail>(); return { busy, error, fields: error?.fields ?? {}, run: async <T,>(f: () => Promise<T>) => { setBusy(true); setError(undefined); try { return await f() } catch (e) { setError(e instanceof ApiFail ? e : new ApiFail(0, 'ERROR', 'Something went wrong. Please try again.')) } finally { setBusy(false) } } } }

'use client'
import { useEffect, useState } from 'react'
import { store } from '@/lib/client'
import { useMe } from './ui'
/* Tags load only when their id is set at build time and the visitor has agreed. Without an id nothing loads and no banner shows. */
const ID = { gtm: process.env.NEXT_PUBLIC_GTM_ID, ga: process.env.NEXT_PUBLIC_GA_ID, clarity: process.env.NEXT_PUBLIC_CLARITY_ID, ads: process.env.NEXT_PUBLIC_ADSENSE_CLIENT, push: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID }
const KEY = 'hk_cookies', any = Object.values(ID).some(Boolean), w = () => window as any
const add = (src: string, o: Record<string, string> = {}) => { if (document.querySelector(`script[src="${src}"]`)) return; const s = document.createElement('script'); s.async = true; s.src = src; for (const [k, v] of Object.entries(o)) s.setAttribute(k, v); document.head.append(s) }
/* Counts the moments that matter. Never sends a name, number or message. */
export const track = (event: string, data: Record<string, string | number> = {}) => { if (typeof window !== 'undefined' && w().dataLayer) { if (ID.gtm) w().dataLayer.push({ event, ...data }); else w().gtag?.('event', event, data) } }
function start() {
  const d = (w().dataLayer ??= [])
  if (ID.gtm) { d.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); add(`https://www.googletagmanager.com/gtm.js?id=${ID.gtm}`) }
  /* With Tag Manager in place, Analytics is set up there; loading it twice would count every visit twice. */
  else if (ID.ga) { w().gtag = function () { d.push(arguments) }; w().gtag('js', new Date()); w().gtag('config', ID.ga); add(`https://www.googletagmanager.com/gtag/js?id=${ID.ga}`) }
  if (ID.clarity) { w().clarity ??= function () { (w().clarity.q ??= []).push(arguments) }; add(`https://www.clarity.ms/tag/${ID.clarity}`) }
  if (ID.ads) add(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ID.ads}`, { crossorigin: 'anonymous' })
  if (ID.push) { w().OneSignalDeferred ??= []; w().OneSignalDeferred.push((o: any) => o.init({ appId: ID.push, serviceWorkerPath: 'OneSignalSDKWorker.js' })); add('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js') }
}
export function Analytics() {
  const [choice, set] = useState<string | null | undefined>(), { me } = useMe(); useEffect(() => { set(store.get(KEY)); const f = () => set(null); addEventListener('hk-cookies', f); return () => removeEventListener('hk-cookies', f) }, [])
  useEffect(() => { if (choice === 'yes') start() }, [choice])
  useEffect(() => { if (choice === 'yes' && ID.push && me !== undefined) w().OneSignalDeferred?.push((o: any) => (me ? o.login(me.id) : o.logout())) }, [choice, me])
  if (!any || choice !== null) return null; const pick = (v: 'yes' | 'no') => { const had = store.get(KEY); store.set(KEY, v); if (v === 'no' && had === 'yes') location.reload(); else set(v) }
  return <section aria-label="Cookies" className="fixed inset-x-0 bottom-0 z-20 border-t-[3px] border-sea bg-white py-4"><div className="wrap flex flex-wrap items-center gap-4"><p className="min-w-[260px] flex-1">We would like to count visits and show relevant ads, using cookies from Google and Microsoft. The site works the same if you say no.</p><div className="flex gap-2"><button className="btn btn-line" onClick={() => pick('no')}>No, thanks</button><button className="btn" onClick={() => pick('yes')}>Allow</button></div></div></section>
}
export const CookieChoice = () => any ? <button className="justify-self-start hover:underline" onClick={() => dispatchEvent(new Event('hk-cookies'))}>Cookie choices</button> : null

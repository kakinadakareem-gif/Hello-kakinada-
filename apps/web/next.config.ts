import type { NextConfig } from 'next'
const csp = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
/* A trial copy (any address other than the real site) must stay out of Google, or it competes with the real one. */
const site = process.env.NEXT_PUBLIC_SITE_URL ?? '', trial = site.startsWith('https://') && !/^https:\/\/(www\.)?hellokakinada\.in\/?$/.test(site)
export default { trailingSlash: true, poweredByHeader: false, turbopack: { root: '../..' }, headers: async () => [{ source: '/:path*', headers: [...(trial ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []), { key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Strict-Transport-Security', value: 'max-age=31536000' }] }] } satisfies NextConfig

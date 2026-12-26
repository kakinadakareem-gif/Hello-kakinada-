import type { NextConfig } from 'next'
const csp = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
export default { poweredByHeader: false, turbopack: { root: '../..' }, headers: async () => [{ source: '/:path*', headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Strict-Transport-Security', value: 'max-age=31536000' }] }] } satisfies NextConfig

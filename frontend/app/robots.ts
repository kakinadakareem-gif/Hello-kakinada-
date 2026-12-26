import { SITE } from '@/lib/server'
export default () => ({ rules: { userAgent: '*', allow: '/', disallow: ['/dashboard/', '/login/', '/register/', '/submit-listing/'] }, sitemap: `${SITE}/sitemap.xml` })

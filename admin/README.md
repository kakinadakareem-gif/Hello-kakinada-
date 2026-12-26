# Hello Kakinada admin panel

For staff only (Next.js). It has no database of its own: everything comes from the backend.

## Run it on your computer

Start the backend first, then:

```bash
cp .env.example .env.local
npm install
npm run dev       # http://localhost:3001
```


## Host it on Vercel

1. Create New → Project, and import this repository. Next to Root Directory press Edit and choose `admin`. Leave the build settings as they are.
2. Add `NEXT_PUBLIC_API_URL` = `https://api.hellokakinada.in` and `NEXT_PUBLIC_SITE_URL` = `https://new.hellokakinada.in`, then deploy.
3. Settings → Domains → add `admin.hellokakinada.in`. Add the CNAME record Vercel shows to the DNS zone in Hostinger.

Sign in only at `admin.hellokakinada.in`. It must equal `ADMIN_URL` in the backend; the `….vercel.app` address cannot sign in. The first account is the `ADMIN_MOBILE` and `ADMIN_PASSWORD` set in the backend.

# Hello Kakinada 2.0

One API and one database behind four clients: the website, the admin panel, and the Android and iOS app.

| Folder | What it is | Address |
|---|---|---|
| `apps/api` | Express, Prisma and MySQL/MariaDB, plus the background worker | `api.hellokakinada.in` |
| `apps/web` | Public website and user dashboards (Next.js) | `hellokakinada.in` |
| `apps/admin` | Standalone admin panel (Next.js) | `admin.hellokakinada.in` |
| `apps/mobile` | Android and iOS app (React Native, Expo) | Play Store, App Store |
| `deploy` | nginx, pm2, backup and restore-check files | |
| `e2e` | Browser tests for the website, admin panel and app screens | |

See `CHECKLIST.md` for what is tested, what is not, and what is needed to go live.

## Run it on your computer

You need Node.js 22 and MariaDB 10.6+ (or MySQL 8).

1. Create a database and user, then copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL`.
2. Copy `.env.example` to `.env.local` in `apps/web` and `apps/admin`, and to `.env` in `apps/mobile`.
3. Install and set up the database:

```bash
npm install
npm run generate -w apps/api
npm run migrate -w apps/api
ADMIN_MOBILE=9000000099 ADMIN_PASSWORD=choose-a-long-one SEED_DEMO=1 npm run seed -w apps/api
```

4. Start each of these in its own terminal:

```bash
npm run api      # http://localhost:4000, documentation at /docs
npm run worker
npm run web      # http://localhost:3000
npm run admin    # http://localhost:3001
```

In development no SMS is sent and no money moves. The SMS code appears on the screen, and payments open a test window.

On Windows, set `ADMIN_MOBILE`, `ADMIN_PASSWORD` and `SEED_DEMO` in `apps/api/.env` instead of on the command line.

## Mobile app

```bash
cd apps/mobile
npm install
npx expo run:android     # needs Android Studio
```

On a real phone, set `EXPO_PUBLIC_API_URL` to your computer's network address. For store builds use EAS Build (`npx eas-cli build`). Set `ANDROID_PACKAGE` to the package name of the app already on the Play Store, if there is one, before the first build.

## Tests

```bash
npm test                          # API tests; they ERASE the database, so they only run on one whose name ends in "test"
python3 e2e/web.py                # these need Playwright and all four services running
python3 e2e/admin.py
python3 e2e/roles.py
python3 e2e/mobile.py             # these two also need the app's browser build on port 8081
python3 e2e/one_backend.py
```

`test/integrations.test.ts` runs the real MSG91, Razorpay, Meta and Google Sheets code against local servers that answer as those companies document. `test/storage.test.ts` needs `pip install 'moto[server]'`.

## Production

Hostinger and Vercel from this one repository: `docs/DEPLOY-HOSTINGER-VERCEL.md`. A VPS instead: `docs/DEPLOY.md`.

## More

- `CHECKLIST.md`: every requirement in the Master Prompt, with its state and proof
- `docs/DATABASE.md`: tables and diagrams
- `docs/COMPONENTS.md`: pages and components
- `/docs` on the running API: all endpoints

## Moving from WordPress

Work on a restored copy of the WordPress database, never the live one.

```bash
WP_DATABASE_URL=mysql://user:pass@127.0.0.1/wp_copy npm run import:wp -w apps/api -- --inspect
```

Read what it lists: the site's own fields, unusual tables and saved code snippets. Then run it without `--inspect`, with `WP_UPLOADS` pointing at the uploads folder. It writes `import-report.json` and can be run again safely.

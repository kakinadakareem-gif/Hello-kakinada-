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

See `STATUS.md` for what is tested, what is not, and what is needed to go live.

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
npm test                          # 45 API tests; they ERASE the database, so they only run on one whose name ends in "test"
python3 e2e/web.py                # needs Playwright and all four services running
python3 e2e/admin.py
```

## Production

Follow `deploy/`. The API refuses to start in production with a test provider, a missing key or an http address.

1. Copy the project to the VPS, fill in the production `.env` files, then run `npm ci`, `npm run generate -w apps/api` and `npm run migrate -w apps/api`.
2. Build with `npm run build -w apps/web` and `npm run build -w apps/admin`. `NEXT_PUBLIC_…` values are fixed at build time.
3. Start with `pm2 start deploy/ecosystem.config.cjs`, and run only one worker.
4. Run `deploy/backup.sh` every night from cron, and `deploy/restore-check.sh` once a month.

Set `COOKIE_DOMAIN` to empty. The website and admin panel reach the API on their own cookies.
Webhooks: payments at `/v1/webhooks/payments`, WhatsApp at `/v1/webhooks/whatsapp`.

## Moving from WordPress

Work on a restored copy of the WordPress database, never the live one.

```bash
WP_DATABASE_URL=mysql://user:pass@127.0.0.1/wp_copy npm run import:wp -w apps/api -- --inspect
```

Compare the field names it lists with `META` at the top of `scripts/import-wordpress.ts`. Then run it without `--inspect`, with `WP_UPLOADS` pointing at the uploads folder. It writes `import-report.json` and can be run again safely.

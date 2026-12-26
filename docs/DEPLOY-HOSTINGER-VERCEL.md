# Hello Kakinada 2.0 deployment guide

Dec 26, 2026 · @Hellokakinada

One GitHub repository runs everything: the API, website and MySQL on Hostinger, the admin panel on Vercel, and the Android and iOS app through the same API. The new site runs at `new.hellokakinada.in` first, so the live WordPress site is not touched until you choose to switch.

## How the parts connect

```
GitHub main ──► Hostinger: website ─► API ─► MySQL
            └─► Vercel: admin panel ─► API
Expo build ───► phones: React Native app ─► API
```

GitHub repository · web, api, admin and mobile folders\
merge to main\
merge to main\
you start a build\
Hostinger\
Vercel\
Phones, built by Expo\
Website · new.hellokakinada.in\
Backend API · api.hellokakinada.in\
MySQL database · only the API connects to it\
Admin panel · admin.hellokakinada.in\
React Native app · Android and iPhone\
code is deployed · requests while people use it

The website, admin panel and app never touch MySQL directly. Follow the steps in order, because each one needs the address made before it.

## Before you start

MSG91 comes first. Everyone signs up with an SMS code, and staff need one at every admin sign-in, so without MSG91 nobody can get in.

| What | Why | Needed |
| --- | --- | --- |
| MSG91 key and an approved OTP template | SMS codes; the API will not start without them | Before step 3 |
| Hostinger Business plan | Website, API and MySQL. It allows [5 Node.js sites](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/); you use 2, and this adds 2 | You have it |
| Vercel Pro | The free Hobby plan is for [non-commercial, personal use only](https://vercel.com/docs/plans/hobby). Pro is listed at [$20 a month](https://vercel.com/platforms/pricing) | Before step 5 |
| Cloudflare R2, or a folder on Hostinger | Photos | Before real listings |
| Expo, Google Play and Apple developer accounts | Building and publishing the app | Before step 6 |
| Razorpay and Meta WhatsApp keys | Payments and WhatsApp. Both can stay `off` at first | Later |

Type keys only into Hostinger, Vercel or Expo settings. Never put them in GitHub, a chat or an email.

## Step 1: The GitHub repository

The code is in `kakinadakareem-gif/Hello-kakinada-`, branch `main`. Each folder goes to one place.

| Folder | What it is | Where it runs |
| --- | --- | --- |
| `apps/web` | Public website and user dashboards | Hostinger |
| `apps/api` | Backend, with the database schema in `prisma/migrations` | Hostinger |
| `apps/admin` | Admin panel | Vercel |
| `apps/mobile` | React Native app | Built by Expo, installed from the stores |

1. Make the repository private: GitHub → Settings → General → Danger Zone → Change repository visibility.
2. Keep one `package-lock.json` at the top level. Do not split the folders into separate repositories.
3. Never commit a `.env` file. Git already ignores them; only the `.env.example` samples are stored.

## Step 2: MySQL database

You create an empty database. The API creates every table itself the first time it starts.

1. In hPanel, open Databases → Management and create a new database, for example `hk2`. Hostinger adds `u179478815_` in front.
2. Use a long password made of letters and numbers only. Symbols such as `@` or `#` break the connection address.
3. Build the connection address and keep it for step 3:

```
mysql://u179478815_hk2:YOUR_PASSWORD@127.0.0.1:3306/u179478815_hk2
```

- The host must be `127.0.0.1`, as [Hostinger advises for Node.js](https://docs.hostinger.com/websites/databases). The `srv1951.hstgr.io` address is only for connections from outside.
- Use a new database, not `u179478815_hellokakinada` or any WordPress one. The API refuses to start on a database that holds another application’s tables, and changes nothing in it.
- You do not import a schema file in phpMyAdmin. When the API starts, it applies any new files in `apps/api/prisma/migrations` and records them.
- A schema change that deletes data stops and waits for you to approve it.

## Step 3: API on Hostinger

1. In hPanel, open Websites → Add website → Node.js Web App. Enter `api.hellokakinada.in` as the domain.
2. Choose Import your Git repository → Connect with GitHub. Allow the Hostinger app to see this repository, using the `kakinadakareem-gif` GitHub account.
3. Choose branch `main` and enter these settings:

| Setting | Value |
| --- | --- |
| Application type | Express |
| Node.js version | 22 |
| Root directory | `/` (the top level, not `apps/api`) |
| Package manager | npm |
| Build script | `build:api` |
| Output directory | leave empty |
| Entry file | `apps/api/server.js` |

4. Add the environment variables below, then press Deploy.

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | The address from step 2 |
| `API_URL` | `https://api.hellokakinada.in` |
| `WEB_URL` | `https://new.hellokakinada.in` |
| `ADMIN_URL` | `https://admin.hellokakinada.in` |
| `APP_SECRET` | 64 random characters. Never change it later |
| `CRON_SECRET` | A different long random text |
| `TRUST_PROXY` | `1` |
| `OTP_PROVIDER` | `msg91` |
| `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID` | From MSG91 |
| `PAYMENT_PROVIDER`, `WHATSAPP_PROVIDER` | `off` until you have the keys |
| `STORAGE_PROVIDER` | `s3` with the `S3_…` values from Cloudflare R2, or `local` |
| `UPLOAD_DIR` | Only with `local`: `/home/u179478815/hk-uploads` |
| `SEED_ON_START` | `1`, first start only |
| `ADMIN_MOBILE`, `ADMIN_PASSWORD` | Your number and a password of 12 or more characters, first start only |

Make each secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Do not set `PORT`; Hostinger provides it. The full list is in `apps/api/.env.example`.

5. Open `https://api.hellokakinada.in/health`. It must show `{"ok":true}`, which proves the API reaches MySQL.
6. In phpMyAdmin, check that the new database now has its tables.
7. Delete `SEED_ON_START`, `ADMIN_MOBILE` and `ADMIN_PASSWORD`, then restart the app.
8. In hPanel, open Advanced → Cron Jobs and add this to run every minute. Hostinger does [not run permanent background workers](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/), so this sends the notifications, alerts and enquiry copies:

```
curl -s -X POST -H "x-cron-secret: YOUR_CRON_SECRET" https://api.hellokakinada.in/internal/burst
```

With `local` photos, keep `UPLOAD_DIR` outside the website folder as shown. Every deployment replaces the website folder and would delete the photos in it.

## Step 4: Website on Hostinger

Add a second Node.js Web App from the same repository, with the domain `new.hellokakinada.in`. Do not choose `hellokakinada.in`: a deployment there would overwrite WordPress.

| Setting | Value |
| --- | --- |
| Application type | Express |
| Node.js version | 22 |
| Root directory | `/` |
| Package manager | npm |
| Build script | `build:web` |
| Output directory | leave empty |
| Entry file | `apps/web/server.js` |

Express is deliberate, although the website is made with Next.js. It makes Hostinger install the whole repository and start our own entry file.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://api.hellokakinada.in` |
| `API_INTERNAL_URL` | `https://api.hellokakinada.in` |
| `NEXT_PUBLIC_SITE_URL` | `https://new.hellokakinada.in` |

The Google, Analytics, Clarity, AdSense and OneSignal ids are optional and listed in `apps/web/.env.example`. Names starting with `NEXT_PUBLIC_` are fixed while building, so redeploy after changing one.

Check that the home page opens, then register with your own mobile number. The trial address tells Google not to index it, so it cannot compete with the live site.

## Step 5: Admin panel on Vercel

1. In Vercel, choose Create New → Project and import the same GitHub repository.
2. Next to Root Directory, press Edit and choose `apps/admin`. Vercel should detect Next.js. Leave the build settings as they are.
3. Add two environment variables and deploy:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://api.hellokakinada.in` |
| `NEXT_PUBLIC_SITE_URL` | `https://new.hellokakinada.in` |

4. In the project, open Settings → Domains → Add Existing and enter `admin.hellokakinada.in`. Vercel shows a CNAME value [unique to your project](https://vercel.com/docs/domains/working-with-domains/add-a-domain).
5. In hPanel, open the DNS zone of `hellokakinada.in` and add one record: type CNAME, name `admin`, value from Vercel. Change no other record, or email may stop.
6. Open `https://admin.hellokakinada.in` and sign in with the mobile and password from step 3, then the SMS code.
7. Open Integrations and press Check now on each service. A service counts as connected only when it turns green there.

Always use `admin.hellokakinada.in`. Sign-in does not work on the `….vercel.app` address or on preview links. The API accepts only the exact address in `ADMIN_URL`, and browsers do not send the sign-in cookie from another domain.

## Step 6: Mobile app and the API

The app talks to the same API as the website, so both show the same accounts and listings. It never connects to MySQL and holds no secret keys.

- The API address is `EXPO_PUBLIC_API_URL`. Requests go to that address plus `/v1`.
- After sign-in, the API gives the app a token. The phone keeps it in secure storage and sends it with each request.
- `apps/mobile/eas.json` already sets the addresses. The `preview` build uses the trial website and `production` uses `hellokakinada.in`.

1. Decide the Android package name. If Hello Kakinada is already on the Play Store, use that app’s name and signing key. It can never be changed later.
2. Prepare Expo once:

```
cd apps/mobile
npm ci
npx eas-cli login
npx eas-cli init
```

3. In the Expo project, add `EAS_PROJECT_ID`, `ANDROID_PACKAGE`, `IOS_BUNDLE_ID` and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` as environment variables. Add them to both the preview and production environments.
4. Make an Android test file and install it on a real phone:

```
npx eas-cli build --platform android --profile preview
```

5. Register, sign in, post a listing with a photo, and find it in the admin panel.
6. After the switch from WordPress, make the store versions:

```
npx eas-cli build --platform all --profile production
npx eas-cli submit --platform android
npx eas-cli submit --platform ios
```

To try the app against your own computer, set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` to the computer’s network address, such as `http://192.168.1.10:4000`. On a phone, `localhost` means the phone itself.

## Step 7: Push changes to every environment

Merging into `main` updates the website, API, database and admin panel. Phones change only when you make a new app build.

The first time on a computer, install Git and Node.js 22, then get the code:

```
git clone https://github.com/kakinadakareem-gif/Hello-kakinada-.git
cd Hello-kakinada-
npm ci
```

For each change after that:

1. Start from the newest code on a new branch:

```
git checkout main
git pull
git checkout -b fix-listing-page
```

2. Make the change, then save and send it:

```
git add .
git commit -m "Fix the listing page title"
git push -u origin fix-listing-page
```

3. On GitHub, open a pull request. The automatic checks run the tests and build the website, admin panel and app.
4. Wait for the green tick, then merge. Hostinger and Vercel deploy on every push to `main` and do not wait for the checks, so never merge on red and avoid pushing straight to `main`.
5. Check `/health`, the website and an admin sign-in.

| What you changed | What happens after merging | What you do |
| --- | --- | --- |
| `apps/api` | Hostinger rebuilds and restarts the API | Check `/health` |
| `apps/api/prisma/migrations` | The API applies the new files as it starts | Export the database in phpMyAdmin before merging |
| `apps/web` | Hostinger rebuilds the website | Look at the page |
| `apps/admin` | Vercel rebuilds the admin panel and skips it when nothing there changed | Sign in |
| `apps/mobile` | Nothing on phones | Make and submit a new build |
| A key or address | Nothing; it is not in GitHub | Change it in Hostinger, Vercel or Expo, then redeploy |

Both Hostinger sites rebuild on every merge, even when only one changed.

### Changing the database

1. Edit `apps/api/prisma/schema.prisma`.
2. On your computer, run `npx prisma migrate dev --name add-shop-timings` inside `apps/api`. Use a local database, never the live one.
3. Commit the new folder in `prisma/migrations` with the code.

Never edit a migration that has already been merged, and never change live tables by hand in phpMyAdmin.

### Keep old apps working

People keep old app versions for months, and the parts do not finish deploying at the same moment. Add new fields and addresses to the API first. Then update the website, admin panel and app to use them. Remove an old one only when no app version needs it.

## Undo a change and fix errors

To undo safely, press Revert on the merged pull request in GitHub and merge the result. For a faster return, use [instant rollback](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/) in Hostinger, which keeps up to 2 earlier versions, or promote an earlier deployment in Vercel. None of these undo a database change; that needs the export you made before merging.

| What you see | Likely cause | Fix |
| --- | --- | --- |
| Runtime log says “Refusing to start in production” | A key is missing or still a test value | The next lines name each one |
| “already holds … tables of something else” | `DATABASE_URL` points at another application’s database | Use the new, empty database |
| `/health` shows `{"ok":false}` | Wrong password, name or host | Use `127.0.0.1` and a password of letters and numbers |
| “Entry file not found” | Root directory is `apps/api` or `apps/web` | Set it to `/` |
| Next.js “Turbopack” build error | Build script is not `build:web` | `build:web` uses webpack, as [Hostinger requires for this version](https://www.hostinger.com/support/how-to-fix-next-js-16-turbopack-build-errors-on-hostinger/) |
| Website or admin loads, but sign-in fails | `WEB_URL` or `ADMIN_URL` does not match the address in the browser | Correct it on the API and restart |
| Website still uses an old address | A `NEXT_PUBLIC_` value changed without a rebuild | Redeploy |
| No notifications or enquiry copies | Cron job missing or wrong secret | Compare it with `CRON_SECRET` |
| Many people hit “too many attempts” together | The API sees one shared address for all visitors | Try `TRUST_PROXY` `2`, then check that the audit log shows your own IP address |
| 503 errors | The hosting plan’s shared process limit is reached | Restart the app. If it repeats, move to a VPS or cloud plan |

## Switch from WordPress later

Keep `hellokakinada.in` on WordPress until all of this is done on the trial address:

- [ ] WordPress data imported from a backup copy and the counts checked
- [ ] Old Google addresses tested with `npm run check:urls`
- [ ] SMS, photos, payments and enquiries proven with real keys
- [ ] App tested on real Android and iPhone devices
- [ ] Fresh backup of the WordPress files and database downloaded

On the day, these addresses change to `https://hellokakinada.in`: `WEB_URL` on the API, `NEXT_PUBLIC_SITE_URL` on the website and on Vercel, and any trial address in Razorpay or Google sign-in. Then both sites are redeployed. Moving the domain from WordPress to the new site replaces what visitors see, so it needs your clear approval and a planned time.

## What has been tested

As of 26 December 2026, nothing has been deployed to Hostinger or Vercel.

- Tested in a clean copy with the settings above: install, build, start, table creation, first admin account, restart, cron call, and refusal of a wrong database.
- All 77 backend tests pass.
- Not tested yet: the builds on Hostinger and Vercel themselves, an Expo build, and real keys. Expect the first deployment to need small corrections.

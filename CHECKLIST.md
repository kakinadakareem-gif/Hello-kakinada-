# Hello Kakinada 2.0: requirement checklist

26 December 2026. Compared line by line against the Master Prompt. Nothing here is live, and hellokakinada.in was only read, never changed.

**What the states mean**

- **Tested**: the real workflow ran here and passed, against a real MariaDB database.
- **Ready, not proven**: built, and tested against a local server that follows the provider's documentation. It counts as proven only after a run with your account or a real phone.
- **Partly**: something named in the last column is missing.
- **Not built**: no code yet.

## The 14 actions you asked for

| # | Action | State | Proof, or what is missing |
|---|---|---|---|
| 1 | Check every requirement against the code | Tested | This document |
| 2 | Find missing, wrong and disconnected features | Tested | “Mistakes found and fixed” below |
| 3 | Google Sheets forwarding and its status | Ready, not proven | `integrations.test.ts` runs the real script that goes into your sheet. Needs your sheet |
| 4 | WordPress and HivePress migration | Ready, not proven | `import.test.ts`, on a database laid out like your live plugins. Needs your export |
| 5 | Mandatory mobile OTP with MSG91. Codes go by email until DLT is approved, by the owner’s choice of 26 December 2026 | Rules tested; MSG91 not proven | `auth.test.ts`, `integrations.test.ts`. Needs MSG91 and DLT |
| 6 | Standalone admin application | Tested | `e2e/admin.py`, `e2e/roles.py` |
| 7 | WhatsApp Business Cloud API | Ready, not proven | `whatsapp.test.ts`, `integrations.test.ts`. Needs Meta |
| 8 | Razorpay | Ready, not proven | `leads-payments.test.ts`, `integrations.test.ts`. Needs test keys |
| 9 | Cloudflare R2 | Ready, not proven | `storage.test.ts`, against an S3 server. Needs a bucket |
| 10 | User, business, employer and property dashboards | Tested | `owner.test.ts`, `e2e/roles.py` |
| 11 | Android and iOS app | Partly | Screens tested in a browser build; both bundles compile. No installable app has been made or run on a phone |
| 12 | One backend and database for all clients | Tested | `e2e/one_backend.py`: app to website to admin and back |
| 13 | SEO, analytics, notifications, old addresses | Partly | Built and tested here. Your 909 real addresses can be checked only after the import |
| 14 | Every other missing requirement | Partly | See “Remaining” |

## Mistakes found and fixed

1. **Leads were marked “forwarded” although nothing was sent.** A lead now becomes FORWARDED only after Google confirms the row. The migration resets the wrongly marked rows.
2. **The WordPress import guessed field names** and left out reviews, saved listings, messages, packages, orders and page views. It now follows the plugin code on your live site.
3. **Two live features had been missed**: private messages between members, and your Excel bulk importer. Both now exist.
4. **A Razorpay payment could be lost** if its webhook never arrived, or if it was approved but not captured. Both are now settled automatically.
5. **Background work needed a VPS, which you do not have.** It can now also run from a cron job.
6. **Owners had one general dashboard**, not separate ones for business, hiring and property.
7. **The listing map** from your address plugin was missing.
8. **Listing pages became slow with many listings.** At 20,000 listings, opening one is about 5 times faster.

## By section of the Master Prompt

### 2. Audit and preservation

| Requirement | State | Notes |
|---|---|---|
| Live site, plugins and theme inspected | Done | Read-only through Hostinger: 3 custom plugins, HivePress and 5 add-ons, theme, hosting plan, databases |
| Database contents inspected | Not done | Needs your export |
| Enquiry popup and Google Sheets source inspected | Not found | In no plugin, theme or snippet file. Probably stored in the database; `--inspect` will show it |
| Existing mobile app and Play Store history | Not done | Not supplied |
| Existing addresses kept, 301 where changed | Tested | Same address patterns; Rank Math redirects imported; `check:urls` tests every address in a sitemap |

### 4. Architecture

| Requirement | State | Notes |
|---|---|---|
| Node, Express, TypeScript, Prisma, MySQL, versioned REST | Tested | 163 endpoints |
| Next.js, Tailwind, Expo | Tested | |
| Storage adapter, type and size checks | Tested | Photos are decoded and rewritten, which also removes GPS data |
| Hosting checked before relying on it | Done | Business plan, no VPS. Both ways are in `docs/DEPLOY.md` |

### 5. Accounts and mobile OTP

| Requirement | State | Notes |
|---|---|---|
| Registration only with a verified mobile | Tested | Cannot be skipped from any client |
| Expiry, resend wait, attempt and rate limits by number and connection | Tested | Adjustable in Settings |
| Limits by device signals | Not built | Number and connection limits only |
| Audit events without the code | Tested | Admin, SMS codes |
| Delivery reports from MSG91 | Ready, not proven | |
| Recovery and number change | Tested | |
| Google sign-in that still requires a mobile | Rules tested; Google not proven | Website and Android. Not on iPhone, because of Apple's rules |
| Ten profile types, extra roles, one account | Tested | |

### 6. WhatsApp consent

| Requirement | State | Notes |
|---|---|---|
| Five separate choices, exact wording and version, source, time | Tested | |
| “All updates” as a clear, explicit choice | Tested | Each topic is still recorded on its own |
| STOP suppresses at once | Tested | English and Telugu |
| Never assumed from registration or a listing | Tested | |

### 7. Listings and moderation

| Requirement | State | Notes |
|---|---|---|
| All listing kinds with their own fields | Tested | Extra questions per category from the admin panel |
| Approval before publishing; reject, change, suspend, archive, feature | Tested | With history and audit log |
| Payment never publishes | Tested | |
| Bulk import from Excel or CSV | Tested | Same columns and duplicate rules as your plugin. Fetching photos from Google Places is not included |

### 8. Dashboards

| Requirement | State | Notes |
|---|---|---|
| User: listings, status, payments, saved, notifications, WhatsApp, security | Tested | |
| Business: listings, leads, performance, plan, ads | Tested | |
| Employer: jobs, applications, expiry, performance | Tested | Applicants cannot attach a resume file |
| Property: sale and rent, enquiries, availability, expiry, performance | Tested | |
| Nobody can open another person's data | Tested | |

### 9. Admin

| Requirement | State | Notes |
|---|---|---|
| All listed sections, with permissions and audit log | Tested | |
| Website visitors from a verified source | Ready, not proven | Google Analytics 4. Shows “Not connected”, never zero |

### 10. Plans and payments

| Requirement | State | Notes |
|---|---|---|
| Adjustable plans, comparison, checkout, signed webhook, expiry, renewal, cancellation | Tested | With a stand-in gateway |
| Real Razorpay | Ready, not proven | |
| Refunds | Tested | Switched off, because your published terms do not allow them |
| Receipts | Tested | |
| GST tax invoices | Not built | Needs your GSTIN and your accountant's rules |

### 11. Leads

| Requirement | State | Notes |
|---|---|---|
| View, Normal, Engaged; popup at 8 seconds and after 5 minutes | Tested | As you described them. The old code was not found to compare |
| Owner, source, type, engagement, forwarding state, follow-up, retention | Tested | Rows already copied to the Google Sheet are not erased by the retention rule |

### 12 and 13. WhatsApp campaigns and safety

| Requirement | State | Notes |
|---|---|---|
| Import, lists, segments, consent checks, builder, test send, schedule, approval, pause, resume, cancel | Tested | With a stand-in for Meta |
| Create a template and send it for review | Ready, not proven | STOP wording is always added |
| Limits read from Meta, never typed in | Ready, not proven | |
| 100,000 contacts | Tested | Imported in 14 seconds |
| Automatic pause on restrictions, low quality or many failures; warning to staff | Tested | |
| Quiet hours, frequency cap, duplicate check, second approver | Tested | |

### 14. Notifications

| Requirement | State | Notes |
|---|---|---|
| In account and on the website, with choices, no repeats, retries | Tested | |
| Alerts for new jobs and other searches | Tested | |
| Local updates from staff | Tested | |
| Email, phone push, browser push | Ready, not proven | SMTP, Expo with Firebase and Apple, OneSignal |
| WhatsApp as a notification channel | Not built | WhatsApp is used for campaigns only |

### 15 to 17. Search, clients and design

| Requirement | State | Notes |
|---|---|---|
| Search, filters, suggestions, areas inside areas | Tested | |
| App: sign-in, search, listings, photos, dashboards, messages, alerts | Tested in a browser build | Not on a phone |
| Last seen listings without a connection; listing links open the app | Ready, not proven | |
| Buying a plan inside the app | Not built on purpose | Apple and Google restrict it. Android opens the website; iPhone does not mention plans |
| Component registry | Done | `docs/COMPONENTS.md` |

### 18 to 21. Data, security, API and tests

| Requirement | State | Notes |
|---|---|---|
| 57 tables with links and indexes | Tested | `docs/DATABASE.md` |
| Migration, reconciliation, rollback, cutover | Ready, not proven | `docs/DEPLOY.md`, steps 5 to 7 |
| Hashing, roles, CSRF, headers, upload checks, signed webhooks, rate limits | Tested | An outside security review has not been done |
| Backup restored and compared | Tested | |
| Monitoring | Partly | Health address, logs, worker status. No outside alert service |
| OpenAPI for every endpoint | Partly | Fields, permissions and errors are described; few full examples |

## What only you can provide

| What | Why | Who starts it |
|---|---|---|
| **Decision: VPS or Business plan** | Everything else is installed there | You |
| **Database backup and uploads folder** | Real migration. Download from hPanel | You |
| **MSG91 account, DLT entity, sender ID, OTP template** | Nobody can register without SMS. Slowest step, so start here | You |
| **Razorpay keys**, test first, and webhook secret | Real payments | You |
| **Meta business, number, app secret, token** | WhatsApp | You |
| **Google Sheet** you want leads in | Forwarding | You paste the script |
| Cloudflare R2 bucket and keys | Photos | You |
| GTM, Clarity, AdSense and OneSignal ids; GA4 property and service account | Analytics, ads, push | You |
| SMTP | Email | You |
| Google sign-in client IDs | Google sign-in | You |
| Google Play, Apple, Expo and Firebase accounts; old package name and signing key | Apps | You |
| An Android phone and an iPhone | Final app test | You |

Never send keys in chat. Put them in the server's `.env` file.

## Remaining

1. Prove each outside service with your accounts.
2. Import your real data, then check all 909 addresses.
3. Build and test the installable apps.
4. Device-based OTP limits, resume upload, GST invoices, WhatsApp as a notification channel, more API examples, an outside alert service, an outside security review.
5. The ₹2,599 bundle: add it under Plans and packages once you confirm what it contains.
6. Telugu text. The Master Prompt does not ask for it.

## Test results

| Test | Result |
|---|---|
| API tests, clean copy, fresh `npm ci` | 75 of 75 passed |
| Browser tests: website, admin, roles, app, one backend | 5 of 5 passed, no script errors |
| Type checks: API, website, admin, app | Passed |
| Migrations compared with the schema | Identical |
| Backup, restore, row counts | Identical |
| Rehearsal with nginx and pm2 in production mode | Every address answered as intended; a restart lost 0 of 60 requests |
| Search with 20,000 listings and 20 visitors at once, on 2 cores | First page 0.14 s, one listing 0.1 s, words 0.6 s, no match 1.3 s (middle values) |

## Build results

| Build | Result |
|---|---|
| Website (Next.js) | Passed |
| Admin (Next.js) | Passed |
| Android code bundle | Passed, 2.9 MB. No APK or AAB: the Android SDK cannot be downloaded here |
| iOS code bundle | Passed, 2.9 MB. No IPA: that needs a Mac or EAS |
| Native Android and iOS projects | Generated; permissions checked |

`npm audit` reports issues in two command-line tools (Prisma and Expo) used while building. They are not part of the running site or app.

## Database migrations

| File | What it does |
|---|---|
| `20261226000000_init` | First 51 tables |
| `20261226010000_campaign_reach_index` | Faster campaign limits |
| `20261226020000_completion` | Lead forwarding state, OTP events, messages, saved searches, daily views, unused paid places, old records. Removes nothing |
| `20261226030000_listing_order_index` | Faster listing pages |

## Choices built in, for you to confirm

1. **Phone numbers** show after a tap and count as a lead. Today they are public. Settings, Listings.
2. **Verified** means staff checked the listing. Today it is sold with Premium.
3. **Refunds** are off. Settings, Payments.
4. **Editing a live listing** sends it back for approval. Price and availability change at once.
5. **A return after one to five minutes** counts as Normal. You did not say what it should be.
6. **Listings end**: jobs after 30 days, rent 45, property 90, businesses 365. Settings, Listings.
7. **Cookies**: Analytics, Clarity, AdSense and OneSignal load only after a visitor agrees. Your numbers will be lower than today's.

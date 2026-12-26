# Status on 26 December 2026

This is a working development build. It is not live and has not touched hellokakinada.in.

"Tested" means the real workflow ran here against a real MariaDB database. "Built, not proven" means the code exists but needs an account, a device or data that was not available.

## Tested

| Area | Evidence |
|---|---|
| Mandatory mobile OTP, expiry, resend wait, attempt and hourly limits | `auth.test.ts` |
| Password, SMS-code and reset sign-in; several roles in one account; account deletion | `auth.test.ts` |
| Old WordPress passwords accepted, then a mobile is required | `auth.test.ts` |
| Listing submission, approval, rejection, changes, expiry and renewal | `listings.test.ts`, browser |
| One person cannot reach another's listings, leads or payments | `listings.test.ts` |
| Search and filters, photos, reviews, category merge and redirects | `listings.test.ts`, browser |
| Lead levels, popup timing, consent, phone reveal, CSV download | `leads-payments.test.ts`, browser |
| Payments: signed webhook, wrong amount, repeats, renewal, refunds, ads | `leads-payments.test.ts`, with a stand-in gateway |
| WhatsApp consent, STOP, import, approval, pause/resume, limits, no double sends | `whatsapp.test.ts`, with a stand-in for Meta |
| 100,000 contacts: import 14 s, audience 3 s, queue 7 s | `test/scale.ts` |
| Admin panel: two-step sign-in, moderation, settings, content, campaign to completion | `e2e/admin.py` |
| Website from sign-up to payment, on desktop and phone sizes | `e2e/web.py` |
| App screens from sign-up to listing and account deletion | `e2e/mobile.py`, in a browser build |
| Android and iOS code compiles; native projects generate | `expo export`, `expo prebuild` |
| Backup and restore with matching row counts | `deploy/restore-check.sh` |

## Built, not proven

| Area | What it needs |
|---|---|
| Real SMS through MSG91 | DLT registration, sender ID, template, MSG91 key |
| Real payments through Razorpay | Approved Razorpay account and test keys |
| Real WhatsApp messages | Verified Meta business, phone number, approved templates |
| Google sign-in | Google client ID. The rules are tested with a stand-in |
| Photos on Cloudflare R2 | Bucket and keys. Local storage is tested |
| Email and phone alerts | SMTP server, an Expo project and Firebase/Apple keys |
| Installable Android and iOS apps, keychain, photo picker, phone alerts | Android Studio or EAS Build, a Mac or EAS for iOS, real phones |
| Import of your real data | WordPress export. Tested only on a small invented database |
| nginx, pm2 and the GitHub checks | A VPS and a repository. These files have not been run |

## Not built yet

- Import of paid plans, orders, reviews, favourites, popup numbers and the lead sheet. Their format is unknown without the export.
- Buying a plan inside the mobile app. The app links to the website until Apple and Google billing rules are settled.
- Website visitor counts in the admin panel. It says "Not connected" instead of showing a made-up number.
- Google Sheets forwarding. Leads can be downloaded as CSV.
- Job alerts for saved searches, and GST tax invoices.
- Telugu translation. The typeface supports it, but all text is English.
- AdSense, Analytics and Clarity tags, and the cookie choice they need.
- A component registry document, load testing and an outside security review.

## Decisions built in, for the owner to confirm

1. **Phone numbers** show after a tap and count as a lead. Today they are public. Change it in Settings, Listings.
2. **Verified** means staff checked the listing. Today the plans page sells it with Premium. Paid plans now show "Premium", and Verified needs a staff click.
3. **Refunds** are off, because the published terms rule them out. Change it in Settings, Payments.
4. **Prices** are those on the live plans page: ₹0, ₹299 and ₹599 a month. The ₹2,599 bundle is not included.
5. **WhatsApp button** stays available on free listings, as on the live site, although the plans page lists it under Premium.
6. **Editing a live listing** sends it back for approval. Price and availability can change straight away.
7. **A return between one and five minutes** counts as Normal. The brief did not say.
8. **Listings expire**: jobs after 30 days, rentals 45, property 90, businesses 365. Change it in Settings, Listings.

## Known package warnings

`npm audit` still reports issues inside the Prisma command-line tool (`effect`, `mysql2`). It runs on your machine during setup and is not part of the running API.

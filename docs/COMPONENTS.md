# Component registry

Made by `node docs/make-registry.mjs`. Edit the notes there, not here. State is local to each component unless it says otherwise; business rules live in `apps/api`.

## Website

### Components

| Component | File | Purpose | Props | Used by | API | Rules and limits |
|---|---|---|---|---|---|---|
| BannerAd, PopupAd | `components/ads.tsx` | Homepage banner and popup ads |  | dashboard/ads, layout.tsx, page.tsx, components/plans.tsx, components/work.tsx | /ads/:id/event, /ads/active | Counting is done by the API |
| Analytics, CookieChoice | `components/analytics.tsx` | Cookie choice; loads Tag Manager, Analytics, Clarity, AdSense and OneSignal after a yes |  | layout.tsx, components/listing-actions.tsx |  | Nothing loads without an id and consent. Never pass personal details to track() |
| MobileOtp, Login, Register, Forgot | `components/auth-forms.tsx` | Registration, sign-in, reset, Google button | purpose, onVerified, meta | dashboard/settings, forgot, login, register | /auth/google, /auth/link-mobile, /auth/login, /auth/login/otp, /auth/otp/request, /auth/otp/verify, /auth/password/reset, /auth/register | Mobile OTP is required by the API; the form cannot skip it |
| Guard | `components/guard.tsx` | Sends signed-out visitors to sign in | children | dashboard/layout.tsx, submit-listing |  | Convenience only. The API enforces access |
| Logo, Header | `components/header.tsx` | Logo and main navigation | light | layout.tsx |  |  |
| ListingActions, ReviewAndReport | `components/listing-actions.tsx` | Phone, WhatsApp, enquiry popup, message, save, review, report | l | listing/[slug] | /leads/config, /listings/:id/contact, /listings/:id/leads, /listings/:id/report, /listings/:id/reviews, /listings/:id/track, /me/favourites, /me/favourites/:id, /me/messages | Popup timings come from Settings; consent must be ticked |
| ListingForm | `components/listing-form.tsx` | The form for every kind of listing | meta, initial, category | dashboard/listings/[id], submit-listing | /me, /me/listings, /me/listings/:id | The API decides what is valid. The admin copy saves through the staff address; keep both in step |
| ListingRow | `components/listing-row.tsx` | One listing in a list | l, compact | dashboard/saved, listing/[slug], page.tsx, components/results.tsx |  |  |
|  | `components/pay.tsx` | Razorpay checkout window |  | components/plans.tsx | /payments/:id/confirm | Success is shown only after the API has checked the payment |
| Plans, BookAd | `components/plans.tsx` | Plan comparison and ad booking | plans, adPackages, onBooked | dashboard/ads, plans | /ads, /me, /me/listings, /plans, /subscriptions/checkout | Prices and benefits come from the API |
| Results | `components/results.tsx` | Filters, results and pages | q, fixed | jobs-in-kakinada, listing-category/[slug], search, vendor/[slug] |  |  |
| SaveSearch | `components/save-search.tsx` | Saves a search and turns on alerts | params, name | components/results.tsx | /me/searches |  |
| SearchForm | `components/search-form.tsx` | Search box with suggestions | meta, q | page.tsx, search |  |  |
| Session, Field, Note, Dialog, Loading | `components/ui.tsx` | Shared basics: fields, notes, dialogs, loading, session | children, label, hint, error, className, kind, title, onClose | 27 files | /me | Used everywhere: test all screens after a change |
| LEAD, Numbers, Performance, AreaPage, UnusedPlaces | `components/work.tsx` | Business, hiring and property dashboards; performance; unused paid places | rows, path, area | dashboard/business, dashboard/jobs, dashboard/listings/[id]/performance, dashboard, dashboard/payments, dashboard/property | /me/ads, /me/credits, /me/credits/:id/use, /me/dashboard/:id, /me/leads, /me/listings, /me/listings/:id/quick, /me/listings/:id/renew, /plans | Figures come from the API and are never estimated here |

### Pages

| Page | Components | API |
|---|---|---|
| `/[...path]` |  | /content/:id, /redirect |
| `/blogs` |  | /content |
| `/categories` |  |  |
| `/dashboard/ads` | BookAd | /me/ads |
| `/dashboard/alerts` |  | /me/searches, /me/searches/:id |
| `/dashboard/business` | AreaPage |  |
| `/dashboard/jobs` | AreaPage |  |
| `/dashboard/leads` |  | /me/leads, /me/leads/:id |
| `/dashboard/listings/[id]` | ListingForm | /me, /me/listings/:id |
| `/dashboard/listings/[id]/performance` | Performance | /me/listings/:id, /me/listings/:id/performance |
| `/dashboard/listings` |  | /me/listings, /me/listings/:id/:id, /me/listings/:id/quick, /plans |
| `/dashboard/messages` |  | /me/messages, /me/messages/:id |
| `/dashboard/notifications` |  | /me/notifications, /me/notifications/read |
| `/dashboard` | Numbers | /me/dashboard, /me/listings |
| `/dashboard/payments/[id]` |  | /me/payments/:id |
| `/dashboard/payments` | UnusedPlaces | /me/payments, /plans |
| `/dashboard/property` | AreaPage |  |
| `/dashboard/reviews` |  | /me/reviews, /me/reviews/:id/reply |
| `/dashboard/saved` | ListingRow | /me/favourites |
| `/dashboard/settings` | MobileOtp | /auth/logout, /me, /me/mobile, /me/notification-preferences, /me/password, /me/sessions, /me/sessions/:id, /me/whatsapp |
| `/forgot` | Forgot |  |
| `/jobs-in-kakinada` | Results |  |
| `/listing/[slug]` | ListingActions, ReviewAndReport, ListingRow | /listings/:id, /redirect |
| `/listing-category/[slug]` | Results | /redirect |
| `/login` | Login |  |
| `/` | BannerAd, ListingRow, SearchForm |  |
| `/plans` | Plans |  |
| `/register` | Register |  |
| `/search` | Results, SearchForm |  |
| `/submit-listing` | Guard, ListingForm |  |
| `/support` |  |  |
| `/vendor/[slug]` | Results | /redirect, /vendors/:id |

## Admin panel

### Components

| Component | File | Purpose | Props | Used by | API | Rules and limits |
|---|---|---|---|---|---|---|
| Table, List, FormDialog, Act, Head, Tag | `components/kit.tsx` | Admin tables, forms, action buttons | cols, rows, empty, path, filters, top, title, fields, initial, onClose, onSave, save, wide, children, label, run, done, cls, confirm, s, t | 21 files |  | Used by every admin section |
| ListingForm | `components/listing-form.tsx` | The form for every kind of listing | meta, initial, category, onSaved | listings | /admin/listings/:id | The API decides what is valid. The admin copy saves through the staff address; keep both in step |
| Shell | `components/shell.tsx` | Admin sign-in, menu and permission check | children | layout.tsx | /admin/auth/login, /admin/auth/logout, /admin/auth/verify, /content, /subscriptions | The API enforces permissions; the menu only hides |
| Session, Field, Note, Dialog, Loading | `components/ui.tsx` | Shared basics: fields, notes, dialogs, loading, session | children, label, hint, error, className, kind, title, onClose, wide | 21 files | /admin/auth/me | Used everywhere: test all screens after a change |

### Pages

| Page | Components | API |
|---|---|---|
| `/ads` | Act, FormDialog, Head, List, Tag | /admin/ads, /admin/ads/:id/status |
| `/audit` | Head, List | /admin/audit |
| `/categories` | FormDialog, Head, Table, F | /admin/categories, /admin/categories/:id, /admin/categories/:id/merge |
| `/contacts` | Act, FormDialog, Head, List, Table | /admin/wa/consent-versions, /admin/wa/contacts, /admin/wa/contacts/:id/history, /admin/wa/import, /admin/wa/lists, /admin/wa/suppress |
| `/content` | FormDialog, Head, Table | /admin/content, /admin/content/:id, /admin/redirects |
| `/integrations` | Act, Head | /admin/integrations, /admin/integrations/:id/check |
| `/leads` | Act, Head, List, Tag | /admin/leads, /admin/leads/:id/forward, /admin/leads/forward |
| `/listings` | Act, Head, List, Tag, ListingForm | /admin/listings, /admin/listings/:id, /admin/listings/:id/flags, /admin/listings/:id/status, /admin/listings/import, /admin/plans, /admin/subscriptions, /me |
| `/locations` | FormDialog, Head, Table | /admin/locations, /admin/locations/:id, /admin/profile-types, /admin/profile-types/:id |
| `/notifications` | Head, List, Tag | /admin/notifications, /admin/notifications/preview, /admin/notifications/send, /me |
| `/` | Head | /admin/overview, /listings |
| `/payments` | FormDialog, Head, List, Tag | /admin/payments, /admin/payments/:id/refund |
| `/plans` | FormDialog, Head, Table, F | /admin/ad-packages, /admin/ad-packages/:id, /admin/plans, /admin/plans/:id |
| `/reviews` | Act, Head, List, Tag | /admin/reports, /admin/reports/:id/resolve, /admin/reviews, /admin/reviews/:id |
| `/roles` | Act, FormDialog, Head, Table | /admin/roles, /admin/roles/:id |
| `/settings` | Act, FormDialog, Head, Table, F | /admin/jobs, /admin/jobs/:id/retry, /admin/settings, /admin/settings/:id |
| `/sms` | Head, List, Tag | /admin/otp-events |
| `/subscriptions` | FormDialog, Head, List, Tag | /admin/subscriptions, /admin/subscriptions/:id/end |
| `/users` | Act, FormDialog, Head, List, Tag | /admin/profile-types, /admin/roles, /admin/users, /admin/users/:id/role, /admin/users/:id/status, /admin/users/:id/verified |
| `/whatsapp/[id]` | Act, FormDialog, Head, Table, Tag | /admin/wa/campaigns/:id, /admin/wa/campaigns/:id/approve, /admin/wa/campaigns/:id/control, /admin/wa/campaigns/:id/submit, /admin/wa/campaigns/:id/test |
| `/whatsapp` | Act, Head, List, Table, Tag | /admin/wa/account, /admin/wa/campaigns, /admin/wa/campaigns/preview, /admin/wa/lists, /admin/wa/templates, /admin/wa/templates/sync, /me |

## Android and iOS app

### Components

| Component | File | Purpose | Props | Used by | API | Rules and limits |
|---|---|---|---|---|---|---|
| Banner | `components/banner.tsx` | Homepage banner ad in the app |  | (tabs)/index.tsx | /ads/:id/event, /ads/active |  |
| GoogleButton | `components/google.tsx` | Google sign-in, Android only | onResult | login.tsx | /auth/google | Hidden on iPhone because of Apple’s rules |
| ListingForm | `components/listing-form.tsx` | The form for every kind of listing | initial | (tabs)/add.tsx, edit.tsx | /me, /me/listings, /me/listings/:id | The API decides what is valid. The admin copy saves through the staff address; keep both in step |
| Need | `components/need.tsx` | Asks people to sign in first | children, why | 17 files |  | Convenience only. The API enforces access |
| MobileOtp | `components/otp.tsx` | Mobile number and SMS code | purpose, onVerified | forgot.tsx, login.tsx, profile.tsx, register.tsx | /auth/otp/request, /auth/otp/verify | Wait times come from the API |
| ListingRow | `components/row.tsx` | One listing in the app | l | 9 files |  |  |
| C, F, T, Btn, Link, Input, Select, Check, Note, Page, Wait, Tag, Rule | `components/ui.tsx` | Shared basics: fields, notes, dialogs, loading, session | v, b, c, style, ...p, label, onPress, kind, busy, disabled, small, hint, error, value, options, onChange, placeholder, detail, children, refresh, retry, t, bg | 30 files |  | Used everywhere: test all screens after a change |

### Pages

| Page | Components | API |
|---|---|---|
| `/(tabs)/account` | Need | /ads, /leads, /me, /me/dashboard, /payments |
| `/(tabs)/add` | ListingForm, Need |  |
| `/(tabs)/index` | ListingRow, Banner | /listings |
| `/(tabs)/search` | ListingRow | /listings, /me/searches |
| `/ads` | Need | /me/ads |
| `/alerts` | Need | /me/searches, /me/searches/:id |
| `/devices` | Need | /me/sessions, /me/sessions/:id |
| `/edit` | ListingForm, Need | /me/listings/:id |
| `/forgot` | MobileOtp | /auth/password/reset |
| `/leads` | Need | /me/leads, /me/leads/:id |
| `/listing/[slug]` | ListingRow | /leads/config, /listings/:id, /listings/:id/contact, /listings/:id/leads, /listings/:id/report, /listings/:id/reviews, /listings/:id/track, /me/favourites, /me/favourites/:id, /me/messages |
| `/login` | MobileOtp, GoogleButton | /auth/link-mobile, /auth/login, /auth/login/otp |
| `/messages` | Need | /me/messages |
| `/my-listings` | Need | /me/listings, /me/listings/:id/:id, /me/listings/:id/quick, /plans |
| `/notifications` | Need | /me/notification-preferences, /me/notifications, /me/notifications/read |
| `/payments` | Need | /me/payments, /plans |
| `/profile` | MobileOtp, Need | /me, /me/mobile, /me/password |
| `/register` | MobileOtp | /auth/register |
| `/reviews` | Need | /me/reviews, /me/reviews/:id/reply |
| `/saved` | Need, ListingRow | /me/favourites |
| `/talk/[id]` | Need | /me/messages, /me/messages/:id |
| `/whatsapp` | Need | /me/whatsapp |
| `/work/[area]` | Need | /leads, /me/dashboard/:id, /me/leads, /me/listings, /me/listings/:id/quick, /me/listings/:id/renew |

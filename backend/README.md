# Hello Kakinada backend

The API, the MySQL schema and the background work. The website, admin panel and app all use it, so **set this up first**.

## Run it on your computer

You need Node.js 22 and an empty MySQL or MariaDB database.

1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. For the first start only, set `ADMIN_MOBILE` and `ADMIN_PASSWORD` (12 or more characters) in `.env`.
3. Run:

```bash
npm install
npm run generate
npm run migrate
npm run seed
npm run dev       # http://localhost:4000, documentation at /docs
npm run worker    # in a second terminal: notifications and alerts
```

Here, SMS codes appear on the screen and no money moves.


## Host it on Hostinger

Websites → Add website → Node.js Web App → Import your Git repository. Choose this repository and branch `main`. Domain: `api.hellokakinada.in`.

| Setting | Value |
|---|---|
| Application type | Express |
| Node.js version | 22 |
| Root directory | `backend` |
| Package manager | npm |
| Build script | `build` |
| Output directory | empty |
| Entry file | `server.js` |

Create a **new, empty** MySQL database first. The tables are created when the API starts. Variables:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE` (password of letters and numbers only) |
| `API_URL` | `https://api.hellokakinada.in` |
| `WEB_URL` | `https://new.hellokakinada.in`; the real address after the switch from WordPress |
| `ADMIN_URL` | `https://admin.hellokakinada.in` |
| `APP_SECRET`, `CRON_SECRET` | Two different long random texts |
| `TRUST_PROXY` | `1` |
| `OTP_PROVIDER` | `email` until SMS is approved, with `SMTP_USER` (a Hostinger mailbox) and `SMTP_PASSWORD`. Then `msg91`, with `MSG91_AUTH_KEY` and `MSG91_OTP_TEMPLATE_ID` |
| `PAYMENT_PROVIDER`, `WHATSAPP_PROVIDER` | `off` until you have the keys |
| `STORAGE_PROVIDER` | `s3` with the `S3_…` values, or `local` with `UPLOAD_DIR` outside the website folder |
| `SEED_ON_START`, `ADMIN_MOBILE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First start only. Remove them afterwards |

Open `https://api.hellokakinada.in/health`. It must show `{"ok":true}`. Then add this cron job for every minute:

```bash
curl -s -X POST -H "x-cron-secret: YOUR_CRON_SECRET" https://api.hellokakinada.in/internal/burst
```

## Codes by email, then by SMS

With `OTP_PROVIDER=email`, registration asks for a mobile number and an email address, and the code goes to the email. The mobile is stored as not verified, and gets no WhatsApp messages.

When DLT and MSG91 are ready, set the two MSG91 values and `OTP_PROVIDER=msg91`, then restart. No code changes. People who joined by email prove their number by SMS once, at their next sign-in.

## Changing the database

Edit `prisma/schema.prisma`, run `npx prisma migrate dev --name what-changed` against a local database, and commit the new folder. Hostinger applies it at the next start. Export the live database first.

## Tests

`npm test` **erases** its database, so it only runs on one whose name ends in `test`. The tables are described in `../docs/DATABASE.md`.

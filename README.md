# Hello Kakinada 2.0

Four separate projects in one repository. Each folder installs, builds and deploys by itself, and has its own README with every step and setting.

| Folder | What it is | Runs on | Address |
|---|---|---|---|
| [`backend`](backend) | API, MySQL tables and background work | Hostinger | `api.hellokakinada.in` |
| [`frontend`](frontend) | Public website and user dashboards | Hostinger | `new.hellokakinada.in`, later `hellokakinada.in` |
| [`admin`](admin) | Admin panel for staff | Vercel | `admin.hellokakinada.in` |
| [`app`](app) | Android and iPhone app | Expo, then the stores | |

Set up `backend` first: the other three get everything from it. Run `npm install` inside the folder you work on, not here.

## Also here

- `docs/DEPLOY-HOSTINGER-VERCEL.md`: putting it online and pushing changes. `docs/DEPLOY.md`: using a VPS instead
- `docs/DATABASE.md`: tables. `docs/COMPONENTS.md`: pages and components
- `PROJECT-NOTES.md`: the business rules, current state and next steps. Start here in a new chat
- `CHECKLIST.md`: every requirement, with its state and proof
- `deploy`: nginx and pm2 files for a VPS
- `e2e`: browser tests across all four. They need Playwright and everything running

## Moving from WordPress

Work on a restored copy of the WordPress database, never the live one. In `backend`:

```bash
WP_DATABASE_URL=mysql://user:pass@127.0.0.1/wp_copy npm run import:wp -- --inspect
```

Read what it lists, then run it without `--inspect` and with `WP_UPLOADS` pointing at the uploads folder. It writes `import-report.json` and can be run again safely.

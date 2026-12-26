# Hello Kakinada frontend

The public website and the user dashboards (Next.js). It has no database of its own: everything comes from the backend.

## Run it on your computer

Start the backend first, then:

```bash
cp .env.example .env.local
npm install
npm run dev       # http://localhost:3000
```


## Host it on Hostinger

Websites → Add website → Node.js Web App → Import your Git repository. Choose this repository and branch `main`. Domain: `new.hellokakinada.in`. Do **not** choose `hellokakinada.in`: that would overwrite the live WordPress site.

| Setting | Value |
|---|---|
| Application type | Express (deliberate: Hostinger then starts our own entry file) |
| Node.js version | 22 |
| Root directory | `frontend` |
| Package manager | npm |
| Build script | `build` |
| Output directory | empty |
| Entry file | `server.js` |

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.hellokakinada.in` |
| `API_INTERNAL_URL` | `https://api.hellokakinada.in` |
| `NEXT_PUBLIC_SITE_URL` | `https://new.hellokakinada.in` |

Redeploy after changing a `NEXT_PUBLIC_` value. The website's address must equal `WEB_URL` in the backend, or sign-in fails.

/* The file a hosting panel starts (Hostinger: entry file apps/web/server.js). Build first with: npm run build:web */
const http = require('node:http')
process.chdir(__dirname)
process.env.NODE_ENV = 'production'
const next = require('next'), port = Number(process.env.PORT) || 3000, app = next({ dev: false, dir: __dirname, hostname: '0.0.0.0', port })
app.prepare().then(() => { const handle = app.getRequestHandler(); http.createServer((q, r) => handle(q, r)).listen(port, () => console.log(`Website on port ${port}`)) }).catch((e) => { console.error('The website could not start:', e); process.exit(1) })

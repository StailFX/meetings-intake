import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const localFile = path => fileURLToPath(new URL(path, import.meta.url))
const host = '127.0.0.1'
const blocked = { detail: 'В локальном просмотре отправка данных отключена.' }
const guest = {
  '/api/session': [200, { mode: 'team' }],
  '/api/auth/me': [401, { detail: 'Войдите' }],
}

// Keep credentials inside the page, even when submitting a valid form.
const entry = `
  import { mountHosted } from './entry'
  window.System = undefined
  const get = window.fetch.bind(window)
  const paths = ${JSON.stringify(Object.keys(guest))}
  window.fetch = async (input, init) => {
    if (paths.includes(input) && (init?.method ?? 'GET') === 'GET') {
      return get(input, { credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' })
    }
    return Response.json(${JSON.stringify(blocked)}, { status: 403 })
  }
  mountHosted(document.getElementById('app'), { apiBaseUrl: '/api' })
`

export default defineConfig(({ command, isPreview }) => {
  if (command !== 'serve' || isPreview) throw new Error('Hero доступен только в режиме разработки.')
  return {
    publicDir: false, // public/preview.html boots the remote Fire.app sandbox.
    server: {
      host, port: 18865, strictPort: true, hmr: false,
      headers: {
        'Content-Security-Policy': [
          "default-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
          "font-src 'self' data:", "media-src 'self' data:", "form-action 'none'",
          "base-uri 'none'", "frame-ancestors 'none'",
        ].join('; '),
      },
    },
    plugins: [{
      name: 'local-hero',
      enforce: 'pre',
      configResolved(config) {
        if (config.server.host !== host) throw new Error('Hero доступен только на 127.0.0.1.')
      },
      transformIndexHtml(html) {
        return html.replace('</head>', '<link rel="icon" href="data:,"></head>').replace('<script src="/vendor/system.min.js"></script>', '')
      },
      resolveId(source, importer) {
        if (source === './Landing' && importer === localFile('./src/Shell.tsx')) {
          return localFile('./src/landing/GuestPreview.tsx')
        }
      },
      transform(_, id) {
        if (id === localFile('./src/dev.tsx')) return entry
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!/^\/api(?:[/?]|$)/.test(req.url)) return next()
          const [status, body] = (req.method === 'GET' && guest[req.url]) || [403, blocked]
          res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          res.end(JSON.stringify(body))
        })
      },
    }],
  }
})

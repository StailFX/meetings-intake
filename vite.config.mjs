import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'

const require = createRequire(import.meta.url)

export default defineConfig({
  base: './',
  plugins: [{
    name: 'serve-systemjs-dev',
    apply: 'serve',
    configureServer(server) {
      const systemJsPath = require.resolve('systemjs/dist/system.min.js')
      server.middlewares.use('/vendor/system.min.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
        res.end(readFileSync(systemJsPath))
      })
    },
  }, {
    name: 'precompress-js',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const entry = bundle['index.js']
      if (entry?.type !== 'chunk') this.error('Missing SystemJS entry index.js')
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type !== 'chunk' || !fileName.endsWith('.js')) continue
        const source = Buffer.from(item.code)
        this.emitFile({ type: 'asset', fileName: `${fileName}.gz`, source: gzipSync(source, { level: 9 }) })
        this.emitFile({ type: 'asset', fileName: `${fileName}.br`, source: brotliCompressSync(source) })
      }
    },
  }],
  build: {
    modulePreload: false,
    rollupOptions: {
      input: 'src/entry.tsx',
      preserveEntrySignatures: 'allow-extension',
      output: { format: 'system', entryFileNames: 'index.js', chunkFileNames: 'assets/[name]-[hash].js' }
    }
  }
})

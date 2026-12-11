import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { defineConfig } from 'vite'

const require = createRequire(import.meta.url)

// The full loader exposes System.delete so a failed import can be retried.
export default defineConfig({
  base: '/',
  build: { outDir: 'dist-stage' },
  plugins: [{
    name: 'stage-systemjs',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'vendor/system.min.js',
        source: readFileSync(require.resolve('systemjs/dist/system.min.js')),
      })
    },
  }],
})

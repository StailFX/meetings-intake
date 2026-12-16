import { brotliCompressSync, gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [{
    name: 'precompress-entry',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const entry = bundle['index.js']
      if (entry?.type !== 'chunk') this.error('Missing SystemJS entry index.js')
      const source = Buffer.from(entry.code)
      this.emitFile({ type: 'asset', fileName: 'index.js.gz', source: gzipSync(source, { level: 9 }) })
      this.emitFile({ type: 'asset', fileName: 'index.js.br', source: brotliCompressSync(source) })
    },
  }],
  build: {
    modulePreload: false,
    rollupOptions: {
      input: 'src/entry.tsx',
      preserveEntrySignatures: 'strict',
      output: { format: 'system', entryFileNames: 'index.js', chunkFileNames: 'assets/[name]-[hash].js' }
    }
  }
})

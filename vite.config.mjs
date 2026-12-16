import { brotliCompressSync, gzipSync } from 'node:zlib'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [{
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

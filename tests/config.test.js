const { execFileSync } = require('node:child_process')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { brotliDecompressSync, gunzipSync } = require('node:zlib')
const pkg = require('../package.json')

test('production build uses the Vite artifact', () => {
  expect(pkg.scripts['build:prod']).toBe('vite build')
})

test('production gzip and Brotli variants decode to the exact SystemJS entry', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'intake-build-'))
  try {
    const vite = join(__dirname, '../node_modules/vite/bin/vite.js')
    execFileSync(process.execPath, [vite, 'build', '--outDir', outDir, '--logLevel', 'error'], {
      cwd: join(__dirname, '..'),
      env: { ...process.env, NODE_ENV: 'production' },
    })
    const entry = readFileSync(join(outDir, 'index.js'))
    for (const [suffix, decode] of [['gz', gunzipSync], ['br', brotliDecompressSync]]) {
      const encoded = readFileSync(join(outDir, 'index.js.' + suffix))
      expect(encoded.length).toBeLessThan(entry.length)
      expect(decode(encoded).equals(entry)).toBe(true)
    }
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}, 30000)

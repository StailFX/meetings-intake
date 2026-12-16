const { execFileSync } = require('node:child_process')
const { mkdtempSync, readdirSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { brotliDecompressSync, gunzipSync } = require('node:zlib')
const pkg = require('../package.json')

function collectJsFiles(dir, prefix = '') {
  const files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) files.push(...collectJsFiles(join(dir, entry.name), rel))
    else if (entry.name.endsWith('.js')) files.push(rel)
  }
  return files.sort()
}

test('production build uses the Vite artifact', () => {
  expect(pkg.scripts['build:prod']).toBe('vite build')
})

test('production build splits workspace and secondary audio out of the guest entry and precompresses every JS chunk', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'intake-build-'))
  try {
    const vite = join(__dirname, '../node_modules/vite/bin/vite.js')
    execFileSync(process.execPath, [vite, 'build', '--outDir', outDir, '--logLevel', 'error'], {
      cwd: join(__dirname, '..'),
      env: { ...process.env, NODE_ENV: 'production' },
    })
    const jsFiles = collectJsFiles(outDir)
    expect(jsFiles).toContain('index.js')
    const lazyChunks = jsFiles.filter(file => file.startsWith('assets/'))
    expect(lazyChunks.length).toBeGreaterThanOrEqual(3)

    for (const file of jsFiles) {
      const chunk = readFileSync(join(outDir, file))
      for (const [suffix, decode] of [['gz', gunzipSync], ['br', brotliDecompressSync]]) {
        const encoded = readFileSync(join(outDir, `${file}.${suffix}`))
        expect(encoded.length).toBeLessThan(chunk.length)
        expect(decode(encoded).equals(chunk)).toBe(true)
      }
    }

    const entryText = readFileSync(join(outDir, 'index.js'), 'utf8')
    // Entry must load in one request without an eager facade chunk round-trip.
    expect(entryText.startsWith('System.register([],')).toBe(true)
    const entryBytes = Buffer.byteLength(entryText)
    // Baseline monolith was 645,560 bytes; splitting workspace + 2 tracks keeps the guest entry well below 430 KB.
    expect(entryBytes).toBeLessThan(430_000)

    const inlineAudio = entryText.match(/data:audio\/mpeg;base64,/g) || []
    expect(inlineAudio).toHaveLength(1)

    const posterData = 'data:audio/mpeg;base64,' + readFileSync(join(__dirname, '../src/voice/poster.mp3'), 'base64')
    const launchData = 'data:audio/mpeg;base64,' + readFileSync(join(__dirname, '../src/voice/launch.mp3'), 'base64')
    const estimateData = 'data:audio/mpeg;base64,' + readFileSync(join(__dirname, '../src/voice/estimate.mp3'), 'base64')
    expect(entryText).toContain(estimateData)
    expect(entryText).not.toContain(posterData)
    expect(entryText).not.toContain(launchData)

    const lazyText = lazyChunks.map(file => readFileSync(join(outDir, file), 'utf8')).join('\n')
    expect(lazyText).toContain(posterData)
    expect(lazyText).toContain(launchData)

    // Authenticated workspace screens must not ship in the initial guest entry.
    expect(entryText).not.toContain('Собрать черновик повестки')
    expect(entryText).not.toContain('Несохранённая аудиозапись и правки будут потеряны.')
    expect(lazyText).toContain('Собрать черновик повестки')
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}, 30000)

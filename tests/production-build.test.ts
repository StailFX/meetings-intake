import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'

function collectJsFiles(dir: string, prefix = ''): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) files.push(...collectJsFiles(join(dir, entry.name), rel))
    else if (entry.name.endsWith('.js')) files.push(rel)
  }
  return files.sort()
}


test('production build keeps secondary audio out of the guest entry and precompresses every JS chunk', () => {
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
    expect(lazyChunks.length).toBeGreaterThan(0)

    for (const file of jsFiles) {
      const chunk = readFileSync(join(outDir, file))
      for (const [suffix, decode] of [['gz', gunzipSync], ['br', brotliDecompressSync]] as const) {
        const encoded = readFileSync(join(outDir, `${file}.${suffix}`))
        expect(encoded.length).toBeLessThan(chunk.length)
        expect(decode(encoded).equals(chunk)).toBe(true)
      }
    }

    const entry = readFileSync(join(outDir, 'index.js'))
    const chunks = lazyChunks.map(file => readFileSync(join(outDir, file)))
    const audio = (name: string) => readFileSync(join(__dirname, '../src/voice', name + '.mp3'), 'base64')
    expect(entry.includes(audio('estimate'))).toBe(true)
    for (const track of ['poster', 'launch']) {
      const payload = audio(track)
      expect(entry.includes(payload)).toBe(false)
      expect(chunks.some(chunk => chunk.includes(payload))).toBe(true)
    }
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}, 30000)

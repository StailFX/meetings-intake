const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const vm = require('node:vm')
const file = path.join(__dirname, '../src/sourceEvidence.ts')
const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const evidence = {}
vm.runInNewContext(compiled, { exports: evidence, URLSearchParams })
const text = '🙂 срок и срок'
const segment = { id: 'r1:s1', text }
const source = { meeting: { id: 'm1', sourceRevisionId: 'r1' }, segmentId: segment.id, segments: [segment] }

test('a range in UTF-16 selects the second occurrence after an emoji', () => {
  const match = evidence.verifyEvidence(source, 'm1', segment.id, '?revisionId=r1&quote=срок&start=10&end=14')
  expect(match.range).toEqual([10, 14])
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?quote=срок&start=9&end=13').error).toBeTruthy()
})
test('identity, revision and canonical pairs must match', () => {
  expect(evidence.verifyEvidence(source, 'm2', segment.id, '').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', 'r2:s1', '').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?revisionId=r2').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?quote=срок').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?quote=' + encodeURIComponent(text)).range).toEqual([0, text.length])
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '?start=&end=0').error).toBeTruthy()
  expect(evidence.verifyEvidence(source, 'm1', segment.id, '').error).toBeUndefined()
})
test('legacy excerpts only highlight a single exact occurrence', () => {
  expect(evidence.uniqueQuoteRange(text, 'срок')).toBeUndefined()
  expect(evidence.uniqueQuoteRange(text, 'рок и')).toEqual([4, 9])
})
test('timings preserve zero and millisecond precision', () => {
  expect(evidence.formatTime(0)).toBe('0:00.000')
  expect(evidence.formatTime(62104)).toBe('1:02.104')
})

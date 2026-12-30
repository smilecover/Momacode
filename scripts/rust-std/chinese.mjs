// Keep the original rustdoc snapshot unchanged. Only prose is translatable.
// A page stores [notice, paragraph 0, ...]. Examples only carry their line
// annotations; the application renders and copies the original source.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'

const dir = 'public/rust-std/'
const file = key => dir + key + '.bin'
const load = key => JSON.parse(gunzipSync(readFileSync(file(key))))
const checksum = key => createHash('sha256').update(readFileSync(file(key))).digest('hex')

function check(source, translation, release) {
  assert.ok(typeof translation === 'string' && translation.trim(), '缺少译文 ' + source.slice(0, 120))
  assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(translation), source.slice(0, 120))
  assert.ok(!translation.includes('�') || source.includes('�'), source.slice(0,120))
  if (source.startsWith('## ')) assert.ok(translation.startsWith('## '), source)
  if (release) {
    assert.match(translation, /\p{Script=Han}/u)
    return
  }
  // Nested rustdoc spans can be merged, e.g. the fragments of Pin<Box<T>>.
  const plain = translation.replaceAll('\x60', '')
  for (const [,code] of source.matchAll(/\x60([^\x60]*)\x60/g))
    if (code) assert.ok(plain.includes(code), '译文缺少行内代码 ' + code + ' · ' + source.slice(0, 90))
}

function comments({mode, value}) {
  if (mode === 'text') return []
  const notes = []
  let previous = -2
  value.split('\n').forEach((line, i) => {
    const text = line.match(/(?:^|\s)\/\/\s+(.+)/)?.[1].trim()
    if (!text) return
    const last = notes.at(-1)
    if (previous === i-1 && /^\s*\/\//.test(line) && !/[.!?:]$/.test(last[1])) {
      last[1] += ' ' + text
    } else {
      notes.push([i+1, text])
    }
    previous = i
  })
  return notes.filter(([,s]) => /[a-z]{2,}/i.test(s.replace(/\x60[^\x60]*\x60/g, '')) &&
    !/^(?:let |fn |use |assert(?:_eq|_ne)?!|https?:|#!?\[)/.test(s))
}

// Export the existing pairs before replacing the English snapshot. Importing
// again after an update requires filling only new or changed paragraphs.
export function chinese(mode = 'check', path) {
  const input = mode === 'import' ? new Map(JSON.parse(readFileSync(path, 'utf8'))) : new Map()
  const pairs = new Map()
  const { packs, releases } = load('index')
  if (mode === 'import') mkdirSync(dir + 'zh', { recursive: true })
  for (const key of [...packs.map((_, i) => 'docs-' + i), 'releases']) {
    const target = 'zh/' + key
    const digest = checksum(key)
    const saved = ['export','check'].includes(mode) ? load(target) : null
    if (saved) assert.equal(saved.source, digest, '译文与原文快照不匹配 ' + key)
    const translate = (text, old) => {
      if (!text) return ''
      const translated = saved ? old : input.get(text)
      if (mode !== 'template') check(text, translated, key === 'releases')
      if (pairs.has(text)) assert.equal(pairs.get(text), translated, text)
      pairs.set(text, translated)
      return translated
    }
    const rows = load(key).map((doc, i) => {
      const old = saved?.rows[i]
      if (key === 'releases') return translate(doc, old)
      return [translate(doc.info, old?.[0]), ...doc.body.map((p, j) => {
        const prior = old?.[j+1]
        if (typeof p === 'string') return translate(p, prior)
        const notes = comments(p)
        return notes.length ? notes.map(([line, s], k) => [line, translate(s, prior?.[k]?.[1])]) : null
      })]
    })
    if (saved) assert.deepEqual(rows, saved.rows)
    if (mode === 'import') writeFileSync(file(target), gzipSync(JSON.stringify({source:digest, rows}), {level:9}))
  }
  if (mode === 'template' || mode === 'export')
    writeFileSync(path, JSON.stringify([...pairs], null, 2))
  console.log('Rust 中文手册', packs.flat().length, '个条目，', releases.length, '版发行记录，去重后', pairs.size, '段文本')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, path] = process.argv
  assert.ok(['check','export','template','import'].includes(mode))
  if (mode !== 'check') assert.ok(path, '请指定译文 JSON 文件路径')
  chinese(mode, path)
}

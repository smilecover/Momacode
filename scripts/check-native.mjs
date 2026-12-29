import { strict as assert } from 'node:assert'
import { execFile } from 'node:child_process'
import { mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { cChapters, cppChapters } from '../src/native-course/index.ts'

const exec = promisify(execFile)
const [language, from = 1, to = Infinity] = process.argv.slice(2)
const chapters = language === 'cpp' ? cppChapters : language === 'c' ? cChapters : [...cChapters, ...cppChapters]
const lessons = chapters.filter(c => c.number >= +from && c.number <= +to).flatMap(c => c.lessons)
assert(lessons.length)
const failures = []
async function check({ id, code, native: { lang, solution, cases }, answer, options }) {
  const cpp = lang === 'cpp'
  assert.notEqual(code, solution)
  assert.equal(new Set(options).size, 3)
  assert(options[answer])
  const dir = await mkdtempDisposable(join(tmpdir(), 'moma-native-'))
  const run = (cmd, args, input = '') => {
    const child = exec(cmd, args, { cwd: dir.path, timeout: 30000, windowsHide: true })
    child.child.stdin.end(input)
    return child
  }
  try {
    for (const [name, source] of [['solution', solution], ['starter', code]]) {
      const file = 'main.' + lang
      await writeFile(join(dir.path, file), source)
      const out = join(dir.path, name + (process.platform === 'win32' ? '.exe' : ''))
      const flags = [cpp ? '-std=c++20' : '-std=c17', '-Wall', '-Wextra', '-pedantic']
      if (name === 'solution') flags.push('-Werror')
      if (process.platform === 'win32') flags.push('-D_CRT_SECURE_NO_WARNINGS')
      else flags.push('-pthread', '-lm')
      await run(cpp ? 'clang++' : 'clang', [...flags, file, '-o', out])
      let mismatch = false
      for (const [input, expected] of cases) {
        const { stdout } = await run(out, [], input && !input.endsWith('\n') ? input + '\n' : input)
        const actual = stdout.replaceAll('\r\n', '\n').replace(/\n$/, '')
        if (name === 'solution') assert.equal(actual, expected, id + ' input ' + JSON.stringify(input))
        mismatch ||= actual !== expected
      }
      if (name === 'starter') assert(mismatch, '初始代码已通过所有用例')
    }
  } finally { await dir.remove() }
}
const queue = lessons.values()
async function worker() {
  for (const lesson of queue) {
    try { await check(lesson) } catch (e) {
      failures.push([lesson.native.lang, lesson.id, e.stderr || e.message, e.actual, e.expected])
    }
  }
}
await Promise.all([worker(),worker(),worker()])
console.log(lessons.length, 'lessons', lessons.reduce((n,l) => n + l.native.cases.length, 0), 'cases', failures)
if (failures.length) process.exitCode = 1

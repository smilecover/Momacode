import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { rustChapters } from '../src/rust-course/index.ts'
import { rustTestResult, withRustTests } from '../src/rust-tests.ts'

const run = promisify(execFile)
const chapters = process.argv.slice(2).map(Number)
const lessons = rustChapters
  .filter(c => !chapters.length || chapters.includes(c.number))
  .flatMap(c => c.lessons)
assert.ok(lessons.length, '没有匹配的 Rust 章节')

async function check({ id, code, rust: { solution, cases } }) {
  assert.notEqual(code, solution, id)
  const dir = await mkdtempDisposable(join(tmpdir(), 'momacode-check-'))
  const execute = (command, args, input = '') => {
    const result = run(command, args, { cwd: dir.path, timeout: 30_000, windowsHide: true })
    result.child.stdin.end(input)
    return result
  }
  const compile = async (name, source, test) => {
    const program = join(dir.path, name + (process.platform === 'win32' ? '.exe' : ''))
    await writeFile(join(dir.path, 'main.rs'), test ? withRustTests(source, cases) : source)
    await execute('rustc', ['--edition=2024', '--error-format=short', ...(test ? ['--test'] : []),
      'main.rs', '-o', program])
    return program
  }
  const test = program => execute(program, ['--test-threads=1', '--color=never'])
  try {
    const program = await compile('example', solution, false)
    await execute(program, [])
    if (id === '12-6') {
      const report = await execute(program, ['--min', '20'], 'Rust,12\nVue,5\nRust,8\n')
      assert.equal(report.stdout.trim(), 'Rust: 20 min')
      await assert.rejects(execute(program, [], 'Rust,12\n\nbad\n'),
        e => e.code === 1 && e.stderr.includes('第 3 行'))
    }
    const { stdout } = await test(await compile('answer', solution, true))
    cases.forEach((_, i) => assert.ok(rustTestResult(stdout, i + 1).ok, id + ' 用例 ' + (i + 1)))
    // Starters must fail in the source or in a lesson test, never due to a timeout.
    await assert.rejects(compile('starter', code, true).then(test), e =>
      (e.code === 1 && /main\.rs:\d+:\d+: error/.test(e.stderr))
      || (e.code === 101 && /test momacode_\d+ \.\.\. FAILED/.test(e.stdout)))
  } catch (error) {
    throw new Error('课时 ' + id + ' 验证失败', { cause: error })
  } finally {
    await dir.remove()
  }
}

const queue = lessons.values()
const failures = []
async function worker() {
  for (const lesson of queue) {
    try { await check(lesson) }
    catch (error) { failures.push(error) }
  }
}
await Promise.all([worker(), worker(), worker()])
if (failures.length) throw new AggregateError(failures, '课程验证失败')
const count = lessons.reduce((n, lesson) => n + lesson.rust.cases.length, 0)
console.log(`已验证 ${lessons.length} 节 Rust 练习、参考答案和 ${count} 条断言。`)

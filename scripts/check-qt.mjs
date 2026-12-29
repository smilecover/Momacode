import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { qtChapters } from '../src/qt-course/index.ts'
import { project } from '../src/qt-course/project.ts'
import { matchesProjectLine } from '../src/project-check.ts'

const exportFiles = process.argv.includes('--export')
const root = 'src-tauri/target/qt-lessons'
const lessons = qtChapters.flatMap(chapter => chapter.lessons)
const catalog = [
  '# Momacode · Qt 6.8 实验册', '',
  '需要 Qt 6.8 或更高版本、支持 C++17 的编译器和 CMake 3.21 以上版本。推荐用 Qt Creator 选择对应的 Desktop Kit。',
  '每节课都有独立目录。先打开 starter 中的 CMakeLists.txt，读题、修改后运行。solution 中是参考实现，两个工程请分开构建。',
  '课堂示例使用桌面 Kit，11-5 的 Android 构建另需匹配版本的 Android Kit。结课项目完整实现位于 12-5/solution。', '',
]
assert.equal(new Set(lessons.map(item => item.id)).size, lessons.length)
assert.equal(new Set(lessons.map(item => item.title)).size, lessons.length)
for (const chapter of qtChapters) {
  catalog.push('## ' + chapter.number + ' · ' + chapter.title, '')
  for (const l of chapter.lessons) {
    const q = l.qt
    assert.ok(q && q.line >= 1, l.id)
    for (const field of [l.title, l.explanation, q.detail, q.pitfall, q.explore, l.task, q.outcome, l.question, l.reason])
      assert.ok(field?.trim(), l.id)
    assert.equal(new Set(l.options).size, 3)
    assert.ok(l.options[l.answer])
    assert.equal(matchesProjectLine(q, l.code), false, l.id)
    assert.equal(matchesProjectLine(q, q.solution), true, l.id)
    const solved = q.solution.split('\n')
    const draft = l.code.split('\n')
    draft[q.line - 1] = solved[q.line - 1]
    assert.deepEqual(draft, solved, l.id)
    assert.equal(matchesProjectLine(q, draft.map(line => '  ' + line).join('\r\n')), true, l.id)
    assert.equal(Object.hasOwn(q.files, q.file), false)
    catalog.push('- [' + l.id + ' ' + l.title + '](' + l.id + '/README.md)')
    for (const [kind, code] of [['starter', l.code], ['solution', q.solution]]) {
      const files = { [q.file]: code, ...q.files }
      assert.ok(files['CMakeLists.txt'] && files['main.cpp'])
      const dest = join(root, l.id, kind)
      if (exportFiles) mkdirSync(dest, { recursive: true })
      for (const [file, content] of Object.entries(files)) {
        assert.match(file, /^[\w.-]+$/)
        assert.doesNotMatch(content, /[«»⇒]/, l.id)
        if (exportFiles) writeFileSync(join(dest, file), content + '\n')
      }
    }
    if (exportFiles) writeFileSync(join(root, l.id, 'README.md'), [
      '# ' + l.id + ' · ' + l.title, l.explanation, q.detail, '**易错点**　' + q.pitfall,
      '## 动手练习', q.file + ' 第 ' + q.line + ' 行', l.task, '## 预期效果', q.outcome,
      '## 深入实验', q.explore, '## 随堂自测', l.question,
      l.options.map((o, i) => 'ABC'[i] + '. ' + o).join('  \n'),
      '<details><summary>核对答案</summary>', 'ABC'[l.answer] + '　' + l.reason, '</details>', '',
    ].join('\n\n'))
  }
  catalog.push('')
}
if (exportFiles) {
  const board = lessons.find(l => l.id === '12-5').qt
  const tests = project('Core Gui Qml Test', {
    [board.file]: board.solution,
    'main.cpp': readFileSync(new URL('./qt-board-test.cpp', import.meta.url), 'utf8'),
  })
  const dest = join(root, '12-5', 'test')
  mkdirSync(dest, { recursive: true })
  for (const [file, text] of Object.entries(tests)) writeFileSync(join(dest, file), text)
  catalog.push('## 结课项目测试', '',
    '用 Qt Creator 打开 12-5/test/CMakeLists.txt，运行 Qt Test，检查空值、越界操作、通知次数、任务顺序、存档恢复和损坏文件保护。测试使用独立数据目录。',
    '将自己的 board.h 复制到 test 目录即可测试自己的实现。', '')
  writeFileSync(join(root, 'README.md'), catalog.join('\n'))
}
console.log(qtChapters.length, 'chapters,', lessons.length, 'Qt labs checked', exportFiles ? 'and exported to ' + root : '')

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, utimesSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { matchesProjectLine } from '../src/project-check.ts'
import { tauriChapters } from '../src/tauri-course/index.ts'

const verify = process.argv.includes('--verify')
const exporting = verify || process.argv.includes('--export')
const labs = tauriChapters.flatMap(ch => ch.lessons)
const root = resolve('src-tauri/target/tauri-lessons')
const ids = new Set()
const names = new Set()
const catalog = [
  '# Momacode · Tauri 2 跨平台开发实验册', '',
  '先安装 Node.js 24、pnpm、稳定版 Rust 和 [Tauri 系统依赖](https://v2.tauri.app/start/prerequisites/)。Windows 需要 MSVC 的 C++ 工具、Windows SDK 与 WebView2。解压到较短的本地路径。', '',
  '各节 README.md 有讲解、题目和测试方法。进入对应课时的 starter 目录完成练习，solution 提供参考实现。初始项目刻意保留了待修改处，部分示例会编译失败或拒绝操作。每次只在一个项目目录启动开发服务器。', '',
  '1. 在含 package.json 的目录执行 pnpm install，首次构建需要下载依赖。',
  '2. 运行 pnpm tauri dev 打开应用。多数实验要点击「运行实验」查看结果。10-2 需要使用 pnpm dev 在浏览器里模拟调用。',
  '3. 执行 pnpm build 验证前端，执行 cargo check --manifest-path src-tauri/Cargo.toml 验证 Rust。10-1、10-3、12-5 另可运行 cargo test --manifest-path src-tauri/Cargo.toml。', '',
  '推荐先做 1-2，再按章节学习。第 6 章采用桌面接口。第 11 章中的 Android 实验需要单独配置 SDK、NDK、JDK 与移动目标。11-5 使用本地模拟清单，不会下载更新。', '',
  '最终项目在 12-5/solution。各课时使用独立应用标识，同一节的 starter 和 solution 共用实验数据，请仅使用练习数据。打包分发自己的项目时，请使用自己的应用标识、图标和签名。', '',
  '## 怎样检验自己真的掌握了', '',
  '每次修改前先写下你预期的结果。运行后再改变一个输入或执行顺序，用观察到的现象解释代码。下面四个实验可以串起整门课。', '',
  '- [跟踪一次调用](2-4/README.md)　从 src/run.ts 开始，找到 invoke 传入的参数、src-tauri/src/lib.rs 中的处理函数和注册位置。分别传入有效值和无效值，记录前端收到的数据结构。对照[命令与返回值](https://v2.tauri.app/develop/calling-rust/)。',
  '- [重现一次冲突](4-3/README.md)　画出两次提交各自读取的版本、取得锁的顺序和最终版本。解释为什么已经加锁，还要检查版本。再看[共享状态](https://v2.tauri.app/develop/state-management/)。',
  '- [追踪权限从哪里生效](7-3/README.md)　对照 build.rs、tauri.conf.json 和 lib.rs，区分生成命令权限、给窗口授权与注册处理器。分别记录启动失败和调用被拒绝时能看到的提示。参考[能力配置](https://v2.tauri.app/security/capabilities/)。',
  '- [独立验收小墨记忆卡](12-5/README.md)　先运行 cargo test --manifest-path src-tauri/Cargo.toml，定位版本冲突用例。修复后再运行测试。在窗口中添加一张卡片，翻面并复习，关闭再打开，检查复习次数。删除后重新启动，确认卡片没有回来。', '',
  '不同课时的 Rust 包同名。独立运行时请保留每个工程默认的 target 目录。若环境中设置了共享 CARGO_TARGET_DIR，请为各课时指定不同的目录，以免混用构建脚本。', '',
]
const put = (path, content) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}
for (const chapter of tauriChapters) {
  catalog.push('## ' + chapter.number + ' · ' + chapter.title, '')
  for (const l of chapter.lessons) {
    const t = l.tauri
    assert.ok(t?.lines?.length && t.lines[0] === t.line, l.id)
    assert.ok(!names.has(l.title) && !ids.has(l.id), l.id)
    names.add(l.title)
    ids.add(l.id)
    for (const text of [l.explanation, t.detail, t.pitfall, t.explore, l.task, t.outcome, l.question, l.reason])
      assert.ok(text?.trim(), l.id)
    assert.equal(new Set(l.options).size, 3)
    assert.ok(l.options[l.answer])
    const draft = l.code.split('\n')
    const solution = t.solution.split('\n')
    for (const line of t.lines) {
      assert.equal(matchesProjectLine(t, l.code, line), false, l.id)
      assert.equal(matchesProjectLine(t, t.solution, line), true, l.id)
      draft[line - 1] = solution[line - 1]
    }
    assert.deepEqual(draft, solution, l.id)
    assert.ok(!Object.hasOwn(t.files, t.file))
    for (const [variant, code] of [['starter', l.code], ['solution', t.solution]]) {
      const folder = join(root, l.id, variant)
      const files = { ...t.files, [t.file]: code }
      const conf = JSON.parse(files['src-tauri/tauri.conf.json'])
      assert.equal(conf.identifier, 'dev.momacode.lab' + l.id.replace('-', 'x'))
      for (const path of ['src/App.vue', 'src/main.ts', 'package.json', 'src-tauri/src/main.rs', 'src-tauri/src/lib.rs', 'src-tauri/build.rs', 'src-tauri/Cargo.toml'])
        assert.ok(files[path], l.id + ' missing ' + path)
      for (const [file, text] of Object.entries(files)) {
        assert.match(file, /^[\w.-]+(?:\/[\w.-]+)*$/)
        assert.ok(!file.split('/').includes('..'))
        assert.doesNotMatch(text, /[«»⇒]/, l.id)
        if (file.endsWith('.json')) JSON.parse(text)
        if (exporting) put(join(folder, file), text + '\n')
      }
      if (!exporting) continue
      const icons = join(folder, 'src-tauri/icons')
      mkdirSync(icons, { recursive: true })
      copyFileSync('src-tauri/icons/icon.ico', join(icons, 'icon.ico'))
      copyFileSync('src-tauri/icons/32x32.png', join(icons, 'icon.png'))
      const lock = join(folder, 'src-tauri/Cargo.lock')
      if (verify && !existsSync(lock)) copyFileSync('src-tauri/Cargo.lock', lock)
    }
    catalog.push('- [' + l.id + ' ' + l.title + '](' + l.id + '/README.md)')
    if (exporting) put(join(root, l.id, 'README.md'), [
      '# ' + l.id + ' · ' + l.title, l.explanation, t.detail, '**易错点**　' + t.pitfall,
      '## 动手试试', t.file + ' 第 ' + t.lines.join('、') + ' 行', l.task,
      '## 预期结果', t.outcome, '## 深入实验', t.explore,
      '## 随堂自测', l.question, l.options.map((o, i) => 'ABC'[i] + '. ' + o).join('  \n'),
      '<details><summary>核对答案</summary>', 'ABC'[l.answer] + '　' + l.reason, '</details>', '',
    ].join('\n\n'))
  }
  catalog.push('')
}
if (exporting) put(join(root, 'README.md'), catalog.join('\n'))
console.log(labs.length, 'Tauri lessons checked,', labs.reduce((n, l) => n + l.tauri.lines.length, 0), 'target lines')
if (verify) {
  const { build } = await import('vite')
  const target = resolve('src-tauri/target/tauri-check')
  const config = join(target, 'tsconfig.json')
  put(config, JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, types: ['vite/client'] },
    include: ['../tauri-lessons/*/solution/src/**/*.ts', '../tauri-lessons/*/solution/src/**/*.vue'],
  }))
  execFileSync(process.execPath, ['node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit', '-p', config], { stdio: 'inherit' })
  for (const { id } of labs) {
    const folder = join(root, id, 'solution')
    await build({ root: folder, logLevel: 'error', build: { outDir: join(target, 'dist', id), emptyOutDir: false } })
    const options = {
      cwd: join(folder, 'src-tauri'), stdio: 'inherit',
      env: { ...process.env, CARGO_TARGET_DIR: process.env.CARGO_TARGET_DIR || target, CARGO_PROFILE_DEV_DEBUG: '0' },
    }
    const args = ['10-1', '10-3', '12-5'].includes(id) ? ['test', '--lib'] : ['check', '--tests']
    // Labs share crate names and a dependency cache. Invalidate the lab itself
    // so Cargo cannot reuse the previous lesson's build script or test binary.
    const now = new Date()
    for (const file of ['build.rs', 'src/lib.rs', 'src/main.rs'])
      utimesSync(join(options.cwd, file), now, now)
    execFileSync('cargo', [...args, '--quiet'], options)
    copyFileSync(join(folder, 'src-tauri/Cargo.lock'), join(root, id, 'starter/src-tauri/Cargo.lock'))
    console.log('verified', id)
  }
}

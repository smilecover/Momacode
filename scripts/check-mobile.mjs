import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { dartChapters } from '../src/mobile-course/dart.ts'
import { flutterChapters } from '../src/mobile-course/flutter.ts'
import { matchesProjectLine } from '../src/project-check.ts'

const verify = process.argv.includes('--verify')
const exporting = verify || process.argv.includes('--export')
const root = resolve('src-tauri/target/mobile-lessons')
const checks = resolve('src-tauri/target/mobile-check')
const manifest = []
const put = (path, text) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text + '\n')
}
const save = (path, content) => {
  manifest.push(path)
  if (exporting) put(join(root, path), content)
}
const instructions = `# 小墨书房 · Dart 与 Flutter

建议使用包含 Dart 的 Flutter 稳定版（本课使用 Flutter 3.50.4 与 Dart 3.14.4，Material 组件采用独立的 material_ui 包）。每节有讲解、自测、starter 初始工程和 solution 参考工程。初始工程保留待修复问题，可能无法编译。先预测结果，再修改并对照。练习时请复制到独立目录。

## 运行 Dart

1. 进入对应的 starter 或 solution 目录，运行 dart pub get。
2. 执行 dart analyze 和 dart run bin/main.dart。网络章节的 HTTP 实验只访问本机回环地址。
3. 在 dart/12-5/solution 下运行 dart run bin/main.dart books.json --json，复制输出的 JSON。无参数运行可查看进度报告。

## 运行 Flutter

1. 用 flutter doctor -v 和 flutter devices 检查环境。运行 flutter create --empty moma_lab 创建带平台壳的新项目。
2. 将一节的 starter 或 solution 目录内容复制到新项目根目录，保留平台文件，使用课时提供的 pubspec.yaml、lib、test 和 assets（如有）。换课建议重新创建空项目以免混用文件。
3. 在项目根目录执行 flutter pub get、flutter analyze、flutter run。带 test 目录的课时可执行 flutter test。首次安装依赖需要联网。第 10 章的通道示例专门练习缺少原生实现时的反馈。
4. 在 flutter/12-5/solution 对应的应用中打开右上角导入导出面板。先复制现有书单留作备份，再粘贴 Dart 样例并替换。给海风读一页后重开，预期变成 6/7。仅使用练习数据。

## 官方延伸阅读

[Dart 语言](https://dart.dev/language) · [模式匹配](https://dart.dev/language/patterns) · [并发](https://dart.dev/language/concurrency) · [Flutter 安装](https://docs.flutter.dev/install) · [布局约束](https://docs.flutter.dev/ui/layout/constraints) · [架构](https://docs.flutter.dev/app-architecture/guide) · [组件测试](https://docs.flutter.dev/cookbook/testing/widget/introduction) · [共享偏好](https://pub.dev/packages/shared_preferences) · [平台通道](https://docs.flutter.dev/platform-integration/platform-channels) · [Android 发布](https://docs.flutter.dev/deployment/android)
`
const toc = [instructions]
const samples = {dart: [], flutter: []}
for (const [kind, chapters] of [['dart', dartChapters], ['flutter', flutterChapters]]) {
  const titles = new Set()
  const ids = new Set()
  let count = 0
  for (const chapter of chapters) {
    toc.push(`\n## ${kind} · ${chapter.number} ${chapter.title}\n`)
    for (const l of chapter.lessons) {
      const task = l.mobile
      const key = kind + '/' + l.id
      assert.equal(task.kind, kind)
      assert.ok(!titles.has(l.title) && !ids.has(l.id), key)
      titles.add(l.title)
      ids.add(l.id)
      for (const field of [l.explanation, task.detail, task.pitfall, task.explore, l.task, task.outcome, l.question, l.reason])
        assert.ok(field.trim(), key)
      assert.equal(new Set(l.options).size, 3, key)
      assert.ok(l.options[l.answer], key)
      const fixed = l.code.split('\n')
      assert.equal(task.lines[0], task.line)
      for (const n of task.lines) {
        count++
        assert.equal(matchesProjectLine(task, l.code, n), false, key)
        assert.equal(matchesProjectLine(task, task.solution, n), true, key)
        fixed[n - 1] = task.solution.split('\n')[n - 1]
      }
      assert.equal(fixed.join('\n'), task.solution, key)
      toc.push(`- [${l.id} ${l.title}](${key}/README.md)`)
      save(key + '/README.md', [
        '# ' + l.id + ' · ' + l.title, l.explanation, task.detail, '**易错点**　' + task.pitfall,
        '## 动手练习', task.file + ' 第 ' + task.lines.join('、') + ' 行', l.task, '## 预期结果',
        kind === 'dart' ? '~~~text\n' + task.outcome + '\n~~~' : task.outcome + '\n\n[查看参考界面](screen.png)', '## 深入实验', task.explore,
        '## 随堂自测', l.question, l.options.map((o,i) => 'ABC'[i] + '. ' + o).join('  \n'),
        '<details><summary>核对答案</summary>', 'ABC'[l.answer] + '　' + l.reason, '</details>',
      ].join('\n\n'))
      if (kind === 'flutter') {
        const screen = 'public/flutter/' + l.id + '.png'
        assert.ok(statSync(screen).size > 500, screen)
        manifest.push(key + '/screen.png')
        if (exporting) copyFileSync(screen, join(root, key, 'screen.png'))
      }
      for (const [variant, code] of [['starter', l.code], ['solution', task.solution]]) {
        const files = { ...task.files, [task.file]: code }
        assert.ok(files['pubspec.yaml'] && files[kind === 'dart' ? 'bin/main.dart' : 'lib/main.dart'], key)
        for (const [file, data] of Object.entries(files)) {
          assert.match(file, /^[\w-]+(?:\/[\w-]+)*\.\w+$/)
          assert.doesNotMatch(data, /[«»⇒]/, key)
          save(key + '/' + variant + '/' + file, data)
        }
        if (variant === 'solution') samples[kind].push({id:l.id, files, expected:task.outcome})
      }
    }
  }
  assert.equal(ids.size, 60)
  console.log(kind, ids.size, 'lessons,', count, 'target lines,', chapters.reduce((sum,c)=>sum+c.minutes,0), 'minutes')
}
save('README.md', toc.join('\n'))
if (exporting) put(join(checks, 'manifest.json'), JSON.stringify(manifest))
if (verify) {
  const run = (tool, args, cwd, capture = false) => {
    const windows = process.platform === 'win32'
    const cmd = windows ? process.env.ComSpec : tool
    return execFileSync(cmd, windows ? ['/d', '/c', tool + '.bat', ...args] : args, {
      cwd, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit', windowsHide: true,
    })
  }
  if (!process.argv.includes('--flutter')) {
    const dart = join(checks, 'dart')
    for (const {id, files} of samples.dart) {
      for (const [name, source] of Object.entries(files)) {
        if (!name.endsWith('.dart')) continue
        put(join(dart, id, name), source.replace('package:moma_lab/title.dart', '../lib/title.dart'))
      }
    }
    run('dart', ['analyze', '--no-fatal-warnings'], dart)
    for (const {id, expected} of samples.dart) {
      const folder = join(root, 'dart', id, 'solution')
      if (id === '11-1') run('dart', ['pub', 'get', '--offline'], folder)
      const output = run('dart', ['bin/main.dart'], folder, true).replaceAll('\r\n','\n').trimEnd()
      assert.equal(output, expected, 'Dart ' + id)
      console.log('Dart', id, 'passed')
    }
  }
  if (!process.argv.includes('--dart')) {
    const flutter = join(checks, 'flutter')
    const config = samples.flutter.find(l=>l.id==='12-5').files['pubspec.yaml']
    put(join(flutter, 'pubspec.yaml'), config.replace('dev_dependencies:', 'dev_dependencies:\n  shared_preferences_platform_interface: ^2.4.2') + '\n  assets:\n    - assets/tip.txt')
    const imports = [
      "import 'package:flutter_test/flutter_test.dart';", "import 'package:material_ui/material_ui.dart';",
      "import 'package:shared_preferences_platform_interface/in_memory_shared_preferences_async.dart';",
      "import 'package:shared_preferences_platform_interface/shared_preferences_async_platform_interface.dart';",
    ]
    const actions = {
      '3-4': `await t.enterText(find.byType(TextFormField).first, '草稿');
    await t.tap(find.text('交换'));
    await t.pumpAndSettle();
    expect(t.widget<EditableText>(find.byType(EditableText).last).controller.text, '草稿');`,
      '8-2': `await t.tap(find.text('重试'));
    await t.pumpAndSettle();
    expect(find.text('海风'), findsOneWidget);`,
      '8-3': `await t.tap(find.text('慢请求'));
    await t.tap(find.text('快请求'));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('新结果'), findsOneWidget);`,
      '10-4': `await t.tap(find.text('页码 0'));
    await t.pumpAndSettle();
    await t.restartAndRestore();
    expect(find.text('页码 1'), findsOneWidget);`,
      '10-5': `await t.tap(find.text('保存夜读'));
    await t.pumpAndSettle();
    expect(find.text('夜读'), findsOneWidget);`,
    }
    const tests = []
    for (const {id, files} of samples.flutter) {
      const module = 'lab' + id.replace('-', '_')
      for (const [file, source] of Object.entries(files)) {
        if (file === 'pubspec.yaml') continue
        put(join(flutter, file.startsWith('assets/') ? '' : module, file), source)
      }
      imports.push(`import '../${module}/lib/main.dart' as ${module};`)
      if (files['test/widget_test.dart']) {
        imports.push(`import '../${module}/test/widget_test.dart' as ${module}Test;`)
        tests.push(`  ${module}Test.main();`)
      }
      const params = ['12-4','12-5'].includes(id) ? 'store: TestStore()' : ''
      tests.push(`  testWidgets('${id}', (t) async {
    await t.pumpWidget(${module}.Lab(${params}));
    await t.pump(const Duration(milliseconds: 50));
    expect(find.byType(MaterialApp), findsOneWidget);
    expect(t.takeException(), isNull);
    ${actions[id] ?? ''}
    await t.pumpWidget(const SizedBox());
  });`)
    }
    put(join(flutter,'test/labs_test.dart'), [imports.join('\n'),
      'class TestStore extends lab12_5Test.Memory implements lab12_4.Storage {}',
      'void main() {', '  SharedPreferencesAsyncPlatform.instance = InMemorySharedPreferencesAsync.empty();',
      ...tests, '}'].join('\n'))
    run('flutter', ['pub','get'], flutter)
    run('flutter', ['analyze','--no-pub','--no-fatal-infos'], flutter)
    run('flutter', ['test','--no-pub','--reporter','expanded'], flutter)
  }
}

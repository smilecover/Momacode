import { chapter, type Lesson } from '../course.ts'

export { chapter }
type Kind = 'dart' | 'flutter'
type Files = Record<string, string>
type Entry = Omit<Lesson, 'id' | 'number' | 'chapter'>

function exercise(kind: Kind) {
  return (
    title: string, minutes: number, explanation: string, detail: string, pitfall: string,
    example: string | Files, task: string, outcome: string, explore: string,
    question: string, correct: string, second: string, third: string, reason: string,
  ): Entry => {
    const main = kind === 'dart' ? 'bin/main.dart' : 'lib/main.dart'
    const files: Files = {
      'pubspec.yaml': `name: moma_lab
publish_to: none
environment:
  sdk: '>=3.6.0 <4.0.0'` + (kind === 'dart' ? '' : `
dependencies:
  material_ui: ^1.0.0
  flutter:
    sdk: flutter
dev_dependencies:
  flutter_test:
    sdk: flutter
flutter:
  uses-material-design: true`),
      ...(typeof example === 'string' ? { [main]: example } : example),
    }
    const contents = Object.values(files).join('\n')
    if (contents.includes('package:shared_preferences/')) {
      files['pubspec.yaml'] = files['pubspec.yaml'].replace('dev_dependencies:', '  shared_preferences: ^2.5.3\ndev_dependencies:')
    }
    if (files['assets/tip.txt']) files['pubspec.yaml'] += '\n  assets:\n    - assets/tip.txt'
    const [file, source] = Object.entries(files).find(([, content]) => content.includes('«'))!
    delete files[file]
    const changes = /«([^\n»]*?)⇒([^\n»]*?)»/g
    const lines = [...new Set([...source.matchAll(changes)].map(m => source.slice(0, m.index).split('\n').length))]
    const options = [second, third]
    const answer = Array.from(title).reduce((v, c) => v + c.charCodeAt(0), 0) % 3
    options.splice(answer, 0, correct)
    return {
      title, minutes, explanation, code: source.replace(changes, '$1'), task, question, answer, options, reason,
      mobile: { kind, file, files, line: lines[0], lines, solution: source.replace(changes, '$2'), detail, pitfall, explore, outcome },
    }
  }
}
export const dart = exercise('dart')
export const flutter = exercise('flutter')

export function program(body: string, declarations = '', imports = '') {
  return [imports, declarations, `void main() {
${indent(body)}
}`].filter(Boolean).join('\n\n')
}
function indent(body: string) {
  return body.split('\n').map(s => s ? '  ' + s : s).join('\n')
}
export function asyncProgram(body: string, declarations = '', imports = '') {
  return program(body, declarations, imports).replace('void main() {', 'Future<void> main() async {')
}
export function screen(child: string, declarations = '', imports = '') {
  return app(`Scaffold(
  appBar: AppBar(title: const Text('小墨书房')),
  body: SafeArea(child: Center(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: ${indent(indent(indent(child))).trimStart()},
    ),
  )),
)`, declarations, imports)
}
export function app(home: string, declarations = '', imports = '') {
  return [imports, `import 'package:material_ui/material_ui.dart';`, `
void main() => runApp(const Lab());

class Lab extends StatelessWidget {
  const Lab({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorSchemeSeed: Colors.indigo),
      home: ${indent(indent(indent(home))).trimStart()},
    );
  }
}`, declarations ? '\n' + declarations : ''].filter(Boolean).join('\n')
}
export function stateful(fields: string, body: string, imports = '', declarations = '') {
  return screen('const Demo()', `class Demo extends StatefulWidget {
  const Demo({super.key});
  @override
  State<Demo> createState() => _DemoState();
}

class _DemoState extends State<Demo> {
${indent(fields)}

  @override
  Widget build(BuildContext context) {
${indent(indent(body))}
  }
}` + (declarations ? '\n\n' + declarations : ''), imports)
}

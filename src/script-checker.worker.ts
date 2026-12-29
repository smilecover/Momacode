import ts from 'typescript'
import zhCN from 'typescript/lib/zh-cn/diagnosticMessages.generated.json'
import type { CompileRequest, Compilation } from './script-engine'

// The compiler and its standard library live entirely in this worker.
const libs = import.meta.glob<string>([
  '/node_modules/typescript/lib/lib.es*.d.ts',
  '/node_modules/typescript/lib/lib.decorators*.d.ts',
], { query: '?raw', import: 'default', eager: true })
const files = new Map<string, ts.IScriptSnapshot>()
for (const [path, content] of Object.entries(libs)) {
  files.set(path.slice(path.lastIndexOf('/')), ts.ScriptSnapshot.fromString(content))
}
files.set('/runtime.d.ts', ts.ScriptSnapshot.fromString(`
declare const console: Record<'log' | 'info' | 'warn' | 'error' | 'debug' | 'table', (...args: unknown[]) => void>
declare function setTimeout(fn: () => void, ms?: number): number
declare function clearTimeout(id: number): void
declare function queueMicrotask(fn: () => void): void
`))
const compiler = ts as typeof ts & { setLocalizedDiagnosticMessages?: (messages: Record<string, string>) => void }
compiler.setLocalizedDiagnosticMessages?.(zhCN)

let file = ''
let version = 0
const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleDetection: ts.ModuleDetectionKind.Force,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true,
  allowJs: true, checkJs: false, skipLibCheck: true, types: [], outDir: '/out',
}
const service = ts.createLanguageService({
  getCompilationSettings: () => options,
  getScriptFileNames: () => [file, '/runtime.d.ts'],
  getScriptVersion: path => path === file ? String(version) : '0',
  getScriptSnapshot: path => files.get(path),
  getCurrentDirectory: () => '/',
  getDefaultLibFileName: () => '/lib.es2022.d.ts',
  fileExists: path => files.has(path),
  readFile: path => {
    const snapshot = files.get(path)
    return snapshot?.getText(0, snapshot.getLength())
  },
  readDirectory: () => [],
})

function compile({ source, lang, types }: CompileRequest): Compilation {
  file = '/main.' + lang
  version++
  // Append type-only assertions. Their diagnostics belong to the test panel.
  const assertions = types.length ? [
    'type __Same<A,B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false',
    'type __Check<T extends true> = T',
    ...types.map(([a,b], i) => `type __Test${i} = __Check<__Same<${a}, ${b}>>`),
  ] : []
  const offset = source.split('\n').length + 2
  files.set(file, ts.ScriptSnapshot.fromString([source, ...assertions].join('\n')))
  const syntax = service.getSyntacticDiagnostics(file)
  const errors = syntax.length ? syntax : lang === 'ts' ? service.getSemanticDiagnostics(file) : []
  const passed = types.map(() => !syntax.length)
  const diagnostics: Compilation['diagnostics'] = []
  for (const d of errors) {
    const pos = d.file?.getLineAndCharacterOfPosition(d.start ?? 0)
    if (types.length && pos && pos.line >= offset && pos.line < offset + types.length) {
      passed[pos.line - offset] = false
    } else if (diagnostics.length < 30) {
      diagnostics.push({
        line: (pos?.line ?? 0) + 1, column: (pos?.character ?? 0) + 1,
        message: 'TS' + d.code + ' · ' + ts.flattenDiagnosticMessageText(d.messageText, '\n'),
      })
    }
  }
  const inferred: string[] = []
  if (!syntax.length && types.length) {
    const program = service.getProgram()!
    const checker = program.getTypeChecker()
    const tests = program.getSourceFile(file)!.statements.slice(-types.length)
    for (const stmt of tests) {
      // Display the compiler's actual left operand of __Same, including unions.
      if (!ts.isTypeAliasDeclaration(stmt) || !ts.isTypeReferenceNode(stmt.type)) continue
      const comparison = stmt.type.typeArguments?.[0]
      if (!comparison || !ts.isTypeReferenceNode(comparison)) continue
      const node = comparison.typeArguments?.[0]
      if (node) inferred.push(checker.typeToString(checker.getTypeFromTypeNode(node), node,
        ts.TypeFormatFlags.InTypeAlias | ts.TypeFormatFlags.NoTruncation).slice(0, 500))
    }
  }
  const js = syntax.length ? '' : service.getEmitOutput(file).outputFiles.find(out => out.name.endsWith('.js'))?.text ?? ''
  return { js, diagnostics, passed, inferred }
}
self.onmessage = ({ data }: MessageEvent<CompileRequest>) => {
  try {
    self.postMessage({ id: data.id, result: compile(data) })
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) })
  }
}

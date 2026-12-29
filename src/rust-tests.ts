import type { RustTask } from './course'

// Appended after the editable file to keep rustc diagnostic lines stable.
export function withRustTests(source: string, cases: RustTask['cases']) {
  return source + '\n\n' + cases.map(([expression, expected], i) =>
    `#[test]\nfn momacode_${i + 1}() { assert_eq!(${expression}, ${expected}); }`
  ).join('\n')
}

// libtest prints failures after the status lines. A panic may have no left/right pair.
export function rustTestResult(stdout: string, number: number) {
  const name = 'momacode_' + number
  const line = stdout.split('\n').find(row => row.startsWith('test ' + name + ' ... '))
  if (!line) return {}
  if (line.trimEnd().endsWith(' ok')) return { ok: true }
  const report = stdout.split('---- ' + name + ' stdout ----')[1]?.split('\n---- ')[0]
  const actual = report?.match(/^\s*left: (.+)\r?\n\s*right: /m)?.[1]
  return { ok: false, actual }
}

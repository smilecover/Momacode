import type { ProjectTask } from './course.ts'

// Compare the target line only. Keep whitespace in literals and discard trailing comments.
function tokens(line: string, hashComments: boolean) {
  const parts: string[] = line.match(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/|::|==|!=|>=|<=|->|\+\+|--|&&|\|\||[\w$]+|[^\s]/g) ?? []
  const comment = parts.indexOf(hashComments ? '#' : '//')
  return JSON.stringify(comment === -1 ? parts : parts.slice(0, comment))
}

export function matchesProjectLine(task: ProjectTask, source: string, line = task.line) {
  const row = line - 1
  const hashComments = task.file === 'CMakeLists.txt' || task.file.endsWith('.toml')
  const target = task.solution.split('\n')[row]
  const current = source.split('\n')[row] ?? ''
  return tokens(current, hashComments) === tokens(target, hashComments)
}

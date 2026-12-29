import type { Lesson, RustTask } from '../course.ts'

export function lesson(
  title: string, minutes: number, explanation: string, detail: string, pitfall: string, explore: string,
  example: string, edit: [string, string], task: string, cases: RustTask['cases'],
  question: string, options: [string, string, string], answer: number, reason: string,
): Omit<Lesson, 'chapter' | 'id' | 'number'> {
  // Keep the same entry point in the starter and the reference solution.
  const code = example.includes('fn main()') ? example : example +
    `\n\nfn main() {\n    println!("{:?}", ${cases[0][0]});\n}`
  const solution = code.replace(edit[0], () => edit[1])
  return {
    title, minutes, explanation, code, task, question, options, answer, reason,
    rust: { detail, pitfall, explore, solution, cases },
  }
}

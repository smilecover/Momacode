import type { Lesson, CTask } from '../course.ts'

export function lesson(
  lang: CTask['lang'], title: string, minutes: number,
  explanation: string, detail: string, pitfall: string, explore: string, task: string,
  code: string, edit: [string, string], cases: CTask['cases'],
  question: string, options: [string, string, string], answer: number, reason: string,
): Omit<Lesson,'id' | 'number' | 'chapter'> {
  const solution = code.replace(edit[0], () => edit[1])
  return {
    title, minutes, explanation, code, task, question, options, answer, reason,
    native: { lang, detail, pitfall, explore, solution, cases },
  }
}

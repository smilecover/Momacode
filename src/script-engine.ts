import type { ScriptTask } from './course'
import harness from './script-runner.js?raw'

export interface CompileRequest extends Pick<ScriptTask, 'lang' | 'types'> {
  source: string
  id: number
}
export interface Compilation {
  js: string
  diagnostics: { line: number, column: number, message: string }[]
  passed: boolean[]
  inferred: string[]
}

let checker: Worker | undefined
let serial = 0
export function compileScript(source: string, task: ScriptTask): Promise<Compilation> {
  checker ??= new Worker(new URL('./script-checker.worker.ts', import.meta.url), { type: 'module' })
  const worker = checker
  const id = ++serial
  return new Promise((resolve, reject) => {
    function cleanup() {
      worker.removeEventListener('message', onResult)
      worker.removeEventListener('error', onError)
    }
    function onResult({ data }: MessageEvent) {
      if (data.id !== id) return
      cleanup()
      if (data.error) reject(new Error(data.error))
      else resolve(data.result)
    }
    function onError() {
      cleanup()
      worker.terminate()
      checker = undefined
      reject(new Error('类型检查器启动失败，请重新运行。'))
    }
    worker.addEventListener('message', onResult)
    worker.addEventListener('error', onError)
    worker.postMessage({ id, source, lang: task.lang, types: task.types } satisfies CompileRequest)
  })
}

// A sandboxed document creates the disposable worker so student code never runs
// with the learning app's origin. The parent discards late messages on reruns.
export function scriptFrame(js: string, task: ScriptTask) {
  const nonce = crypto.randomUUID()
  const checks = task.cases.map(([expr]) => 'async () => (' + expr + ')').join(',\n')
  const body = js.replace(/^export \{\};?$/gm, '').replace(/^export (?=(async )?(function|const|let|class|var) )/gm, '')
  const source = JSON.stringify(`"use strict";
${harness}
;(async function () {
${body}
await __momaRun([${checks}])
})().catch(error => postMessage({ kind: 'failure', text: String(error) }))`)
    .replace(/</g, '\\u003c')
  return `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; worker-src blob:">
<script nonce="${nonce}">
  const url = URL.createObjectURL(new Blob([${source}], { type: 'text/javascript' }))
  const worker = new Worker(url)
  function send(data) { parent.postMessage(data, '*') }
  worker.onmessage = e => send(e.data)
  worker.onerror = e => send({ kind: 'failure', text: e.message || '运行失败，请检查代码。' })
  addEventListener('pagehide', () => worker.terminate())
</script>`
}

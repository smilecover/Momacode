import type { Lesson } from './course'

// Only the fixed lesson markup is HTML. Insert the learner's stylesheet as text.
export function renderCss(source: string, task: Pick<NonNullable<Lesson['css']>, 'markup' | 'checks'>, dark: boolean) {
  const nonce = crypto.randomUUID()
  const css = JSON.stringify(source).replace(/</g, '\\u003c')
  return `<!doctype html>
<html lang="zh-CN" data-theme="${dark ? 'dark' : 'light'}">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
  <style>
    :where(html) { font: 16px/1.6 'Segoe UI','Microsoft YaHei',sans-serif; color: #26354a; }
    :where(html[data-theme="dark"]) { color-scheme: dark; color: #edf4ff; background: #162233; }
    :where(body) { margin: 16px; }
    :where(h1,h2,h3,p,ul) { margin: 0; }
    :where(h1) { font-size: 24px; }
    :where(h2) { font-size: 20px; }
    :where(button,input) { font: inherit; }
    :where(button) { cursor: pointer; }
  </style>
  <script nonce="${nonce}">
    const sheet = document.createElement('style')
    sheet.textContent = ${css}
    document.head.append(sheet)
  </script>
</head>
<body>
  ${task.markup}
  <script nonce="${nonce}">
    const checks = ${JSON.stringify(task.checks.map(([selector, property]) => [selector, property]))}
    function report() {
      const values = checks.map(([selector, property]) => {
        const at = selector.indexOf('::')
        const element = document.querySelector(at < 0 ? selector : selector.slice(0, at))
        if (!element) return ''
        return getComputedStyle(element, at < 0 ? null : selector.slice(at)).getPropertyValue(property).trim()
      })
      parent.postMessage({ type: 'css-check', values, width: innerWidth }, '*')
    }
    addEventListener('message', event => {
      if (event.source !== parent || event.data?.type !== 'theme') return
      document.documentElement.dataset.theme = event.data.dark ? 'dark' : 'light'
      report()
    })
    // Wait for the viewport and layout before reading resolved sizes.
    addEventListener('load', () => {
      new ResizeObserver(report).observe(document.documentElement)
      document.fonts.ready.then(report)
    })
  </script>
</body></html>`
}

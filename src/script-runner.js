// Bundled as text. Runs inside the disposable exercise worker.
const __momaRun = (() => {
  const send = self.postMessage.bind(self)
  const format = value => {
    if (value instanceof Error) return String(value)
    if (typeof value === 'bigint') return String(value) + 'n'
    if (typeof value === 'number' && !Number.isFinite(value)) return String(value)
    try { return JSON.stringify(value) ?? String(value) }
    catch { return String(value) }
  }
  let logs = 0
  for (const level of ['log', 'info', 'warn', 'error', 'table', 'debug']) {
    console[level] = (...args) => {
      if (++logs > 100) return
      const line = args.map(v => typeof v === 'string' ? v : format(v)).join(' ')
      send({ kind: 'log', level, text: line.slice(0, 3000) })
    }
  }
  self.addEventListener('unhandledrejection', event => {
    send({ kind: 'failure', text: format(event.reason) })
  })
  return async tests => {
    const results = []
    for (const test of tests) {
      try { results.push(format(await test()).slice(0, 2000)) }
      catch (error) { results.push('抛出 ' + format(error).slice(0, 500)) }
    }
    send({ kind: 'done', results })
  }
})()

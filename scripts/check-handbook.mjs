import assert from 'node:assert/strict'
import { runnerImport } from 'vite'
import { compileScript, parse } from 'vue/compiler-sfc'

const { module: book } = await runnerImport('./src/handbook/index.ts')
const { collections, inExample, searchEntries, searchBoth } = book
const { html, vue3 } = collections
const entries = [...html, ...vue3]
assert.equal(html.length, 145)
assert.equal(vue3.length, 47)
const ids = new Set(entries.map(e => e.id))
assert.equal(ids.size, entries.length, 'Duplicate handbook route')
const requireSet = (list, prefix) => {
  for (const key of list.split(' ')) assert(ids.has(prefix + key), 'Missing ' + key)
}
// HTML Living Standard element index, including the two foreign roots.
requireSet('a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark math menu meta meter nav noscript object ol optgroup option output p picture pre progress q rp rt ruby s samp script search section select selectedcontent slot small source span strong style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr', 'h-')
requireSet('hidden text search tel url email password date month week time datetime-local number range color checkbox radio file submit image reset button', 'h-input-')
requireSet('template slot component transition transitiongroup keepalive teleport suspense script script-setup style key ref is', 'v-')
requireSet('text html show if else else-if for on bind model slot pre once memo cloak', 'v-v-')
for (const e of entries) {
  assert.match(e.id, /^[a-z0-9-]+$/)
  assert(e.purpose && e.trap && e.challenge && e.code && e.rules.length >= 2, e.id)
  if (e.lang === 'html' && !e.note && /^<[a-z0-9]+>$/.test(e.label)) {
    assert(e.code.includes(e.label.slice(0, -1)), 'Missing tag in ' + e.id)
  }
  if (e.lang === 'vue3' && !e.note) {
    const { descriptor, errors } = parse(e.code, { filename: 'App.vue' })
    assert.deepEqual(errors, [], e.id)
    compileScript(descriptor, { id: 'test', inlineTemplate: true, genDefaultAs: '__Component' })
  }
}
for (const [query, expected] of [['<input>','h-input'],['v-model','v-v-model'],['@click','v-v-on'],[':style','v-bind-style'],['<KeepAlive>','v-keepalive']]) {
  assert.equal(searchBoth('html', query)[0]?.id, expected)
}
assert.equal(searchEntries(vue3,'slot')[0].id, 'v-slot')
assert.equal(searchEntries(html,'slot')[0].id, 'h-slot')
assert.equal(searchEntries(html,'没有这个标签xyz').length, 0)
const used = inExample('vue3', '<template><input type="email" v-model="mail"><button @click="go">GO</button></template>')
for (const id of ['v-template','v-v-on','v-v-model','h-input-email','h-button']) assert(used.some(e => e.id === id), id)
console.log('Handbook verified', { html: html.length, vue: vue3.length, live: entries.filter(e => !e.note).length })

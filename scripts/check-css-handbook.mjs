import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const {module: book} = await runnerImport('./src/css-handbook/index.ts')
const {module: {collections}} = await runnerImport('./src/handbook/index.ts')
const {module: {cssForHtml}} = await runnerImport('./src/css-tag-help.ts')
const {module: {cssChapters}} = await runnerImport('./src/css-course.ts')
const {properties, facts, lookup, example, topics, groups, tagNames, tagsFor, declarations} = book

assert.equal(properties.length, 1026)
assert.deepEqual(new Set(topics.keys()), new Set(Object.keys(facts)))
assert.deepEqual(lookup(''), properties)
assert.equal(groups.length, new Set(properties.map(x => x.category)).size)
const ids = new Set()
for (const item of properties) {
  const {name,title,note,value,demo} = item
  const sample = example(item)
  const key = name === '--*' ? '--accent' : name
  assert(/^(?:-?[a-z][a-z0-9-]*|--\*)$/.test(name), name)
  assert(title && value && note && demo.scope && demo.tip && demo.tags.length && facts[name].status, name)
  assert(sample.css.markup && sample.code.includes('\n  ' + key + ': ' + value + ';\n'), name)
  assert(sample.css.checks[0][0] && sample.css.checks[0][1] === key,name)
  assert.equal(sample.code.includes('@demo'), false, name)
  assert(!/<script|on\w+\s*=/i.test(sample.css.markup), name)
  assert(!ids.has(sample.id), name)
  ids.add(sample.id)
  assert.equal(lookup(name)[0]?.name,name)
  for (const sub of facts[name].children ?? []) assert(topics.has(sub), sub)
  if (facts[name].alias) assert(topics.has(facts[name].alias),name)
  if (facts[name].browsers) assert.equal(facts[name].browsers.length,5)
}
for (const entry of collections.html.filter(x => /^<[a-z0-9]+>$/.test(x.label))) {
  const target = cssForHtml(entry.id)
  assert(target && tagNames.includes(target.tag),entry.id)
}
for (const [term, expected] of [
  ['<img>', 'object-fit'], ['input', 'accent-color'], ['<table>','border-collapse'],
  ['<path>', 'd'], ['<textarea>', 'resize'], ['--theme-color','--*'],
  ['display: flex','display'], ['网格','grid'], ['圆角','border-radius'],
]) assert(lookup(term).some(x=>x.name === expected), term)
for (const [key,tag,absent] of [
  ['grid-template-columns','div','img'],['flex-grow','img','head'],
  ['accent-color','progress','span'],['object-fit','video','div'],
  ['border-collapse','table','input'],['stroke-width','path','form'],
]) {
  assert(tagsFor(key).includes(tag),key)
  assert(!tagsFor(key).includes(absent),key)
}
assert.equal(facts['object-fit'].applies,'替换元素（具体类型可能有限制）')
assert.equal(facts['grid-template-columns'].applies,'网格容器')
assert.equal(facts['flex-grow'].applies,'弹性项目')
assert.equal(lookup('xyz不存在').length,0)
assert.equal(lookup('<不存在>').length,0)
assert.equal(lookup('margin','','','标准轨道').some(item=>facts[item.name].status!=='标准轨道'),false)
assert.deepEqual(declarations('/* height: 1px */ .box { color: red; --x: teal; display: grid; }'),['color','--*','display'])
const lessons = cssChapters.flatMap(x => x.lessons)
for (const lesson of lessons) assert(declarations(lesson.code + '\n' + lesson.css.solution).length,lesson.title)
console.log('CSS handbook verified', {properties:ids.size,categories:groups.length,tags:tagNames.length,lessons:lessons.length})

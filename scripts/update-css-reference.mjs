// Manual refresh only. Normal builds and the handbook work offline.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

async function dataset(name, version, file, digest) {
  const tarball = name.split('/').pop() + '-' + version + '.tgz'
  let data
  if (process.argv[2]) {
    data = readFileSync(process.argv[2] + '/' + name.replace(/^@/, '').replace('/', '-') + '-' + version + '.tgz')
  } else {
    const response = await fetch('https://registry.npmjs.org/' + name + '/-/' + tarball)
    if (!response.ok) throw Error(response.status + ' loading ' + name)
    data = Buffer.from(await response.arrayBuffer())
  }
  if (createHash('sha512').update(data).digest('base64') !== digest) throw Error('Unexpected archive for ' + name)
  return JSON.parse(execFileSync('tar', ['-xzOf', '-', 'package/' + file], { input: data, maxBuffer: 32 * 1024 * 1024 }))
}
const [ref, mdn, bcd] = await Promise.all([
  dataset('@webref/css', '8.8.4', 'css.json', 'LPQjIPnD+ThecXKrFfebxj3nwRyCGo1u/ktvqrXu3UzBnyrYG8+dhdvp2cx43XE/K+n5rkC7zHbpWDm49GQZjw=='),
  dataset('mdn-data', '2.39.0', 'css/properties.json', 'fBXxz7+F85pp4R5XvwTjEjVDF79jX0okIyEBCshHIUL4mG9PphOQ1COprPy1psbmoQz40bAOD/BTP3Lfbey/2g=='),
  dataset('@mdn/browser-compat-data', '8.1.14', 'data.json', 'nIUMIb8iiEJMU9B/gPRTn01WAgZ0xw1Ig6QHY/4FLe/J7WpwruAZfJXwtnI/iiHPoVsMgCuZEZzNv+uff4RBeA=='),
])
const refs = Object.fromEntries(ref.properties.map(p => [p.name, p]))
const scopes = JSON.parse(readFileSync('scripts/css-scopes.json','utf8'))
function scope(property, visited = new Set()) {
  if (!property || visited.has(property.name)) return
  visited.add(property.name)
  const key = property.appliesTo?.toLowerCase().replace(/\s*\[[^\]]+\]/g,'').replace(/\.$/,'')
  if (!key) return
  if (key.includes('individual properties')) return '分别参见各子属性'
  if (key.startsWith('same as ')) {
    const sources = key.slice(8).split(/,\s*(?:and )?| and /)
    const all = [...new Set(sources.map(source => scope(refs[source], new Set(visited))).filter(Boolean))]
    return all.join('；') || '分别参见各子属性'
  }
  if (!scopes[key]) throw Error('Missing CSS scope translation: ' + key)
  return scopes[key]
}
const compat = bcd.css.properties
compat['--*'] = compat['custom-property']
delete compat['custom-property']
function version(support) {
  const list = [support].flat().filter(Boolean)
  const active = list.find(s => s.version_added && !s.version_removed && !s.flags && !s.alternative_name && !s.prefix)
  if (!active) return list.some(s => s.version_added && !s.version_removed) ? '需条件' : list.some(s => s.version_added === false || s.version_removed) ? '未支持' : '未知'
  return (active.version_added === true ? '支持' : active.version_added) + (active.partial_implementation ? ' 部分' : '')
}
const output = []
for (const name of [...new Set([...Object.keys(refs), ...Object.keys(mdn), ...Object.keys(compat)])].sort()) {
  const c = compat[name]?.__compat
  const r = refs[name]
  const alias = r?.legacyAliasOf
  const base = refs[alias] ?? r
  const m = mdn[name] ?? mdn[alias]
  const state = c?.status
  const status = state?.deprecated || m?.status === 'obsolete' ? '已弃用' :
    name.startsWith('-') && name !== '--*' ? '前缀' : alias ? '别名' :
    state?.experimental || m?.status === 'experimental' ? '实验' :
    state?.standard_track === false || m?.status === 'nonstandard' ? '非标准' :
    !c && !m ? '草案' : '标准轨道'
  const initial = base?.initial ?? m?.initial
  const children = base?.longhands ?? (Array.isArray(m?.initial) ? m.initial : undefined)
  const inherited = base?.inherited?.toLowerCase() ?? (typeof m?.inherited === 'boolean' ? m.inherited ? 'yes' : 'no' : '')
  const record = {
    status, alias,
    applies: scope(base),
    syntax: r?.syntax ?? m?.syntax,
    initial: name === '--*' ? '未注册时为保证无效值' :
      Array.isArray(initial) || /individual|longhands/i.test(initial) ? '见各子属性' :
      initial === 'noneButOverriddenInUserAgentCSS' ? 'none（浏览器默认样式可能覆盖）' :
      initial === 'zoomForTheTopLevelNoneForTheRest' ? '顶层 zoom，其他 none' :
      /seeProse|TBD|dependsOn/.test(initial) ? undefined : initial,
    inherit: inherited === 'yes' ? '是' : inherited === 'no' ? '否' : inherited ? '见定义' : undefined,
    children: children?.length ? children : undefined,
    source: r?.href ?? c?.mdn_url ?? m?.mdn_url,
    browsers: c && ['chrome','firefox','safari','chrome_android','safari_ios'].map(key => version(c.support[key])),
  }
  output.push('  ' + JSON.stringify(name) + ': ' + JSON.stringify(record))
}
writeFileSync('src/css-handbook/properties.json', '{\n' + output.join(',\n') + '\n}\n')
console.log('CSS reference', output.length)

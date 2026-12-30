import { facts, topics, type Topic } from './model'
import './layout'
import './interaction'
import './graphics'
import './legacy'
import './supplement'

export { facts, example, topics, type Topic } from './model'
export const propertyLink = (name: string) => '#css/tags/' + name
const common: Record<string, string> = {
  img:'object-fit object-position width height max-width aspect-ratio display border-radius image-rendering',
  video:'object-fit object-position aspect-ratio width height max-width',
  input:'accent-color caret-color appearance field-sizing outline color padding border font-size',
  textarea:'resize field-sizing caret-color white-space overflow font-family',
  button:'background-color color padding border border-radius cursor outline transition',
  select:'appearance field-sizing color font-size border padding',
  div:'display width height margin padding background-color border border-radius position',
  span:'color font-size font-weight display white-space text-decoration vertical-align',
  p:'color font-size line-height text-align text-indent white-space text-overflow overflow-wrap',
  table:'border-collapse border-spacing table-layout empty-cells caption-side',
  li:'list-style list-style-type list-style-position list-style-image',
  ul:'list-style list-style-type padding margin display gap', ol:'list-style-type counter-reset list-style',
  a:'color text-decoration text-underline-offset cursor display', svg:'fill stroke stroke-width',
  path:'d fill stroke stroke-width stroke-linecap stroke-dasharray', progress:'accent-color width height',
  section:'display grid-template-columns flex-direction gap padding container-type',
  nav:'display justify-content align-items gap position', html:'color-scheme scroll-behavior font-size',
  body:'margin background-color font-family color line-height', h1:'font-size font-weight line-height text-wrap',
  'td':'vertical-align padding border text-align', th:'font-weight vertical-align padding border',
  pre:'white-space overflow tab-size font-family', code:'font-family color background-color white-space',
  audio:'display width margin', canvas:'width height display image-rendering object-fit', iframe:'frame-sizing width height border',
  col:'width background-color border visibility', colgroup:'width background-color border visibility',
  optgroup:'color background-color font-weight font-size', selectedcontent:'display color font-size align-items gap',
  br:'display clear', option:'color background-color font-family font-size',
  tr:'background-color height visibility border', meter:'width height appearance', rt:'font-size color ruby-align',
}
const broad = 'display visibility color background background-color background-image background-size background-position margin padding width height min-width max-width min-height max-height box-sizing border border-color border-radius box-shadow opacity outline position inset z-index cursor font font-size font-family line-height text-align transform transition animation filter --*'.split(' ')
const visual = new Set(('a abbr address article aside audio b bdi bdo blockquote body button canvas caption cite code data dd del details dfn dialog div dl dt em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr html i iframe img input ins kbd label legend li main mark math menu meter nav object ol output p picture pre progress q rp rt ruby s samp search section select slot small span strong sub summary sup svg table tbody td textarea tfoot th thead time tr u ul var video embed').split(' '))
const recommended = new Map(Object.entries(common).map(([name, names])=>[name,names.split(' ')]))
const sectionOrder = [...new Set([...topics.values()].map(item=>item.category))]
export const properties = [...topics.values()].sort((a,b)=>sectionOrder.indexOf(a.category)-sectionOrder.indexOf(b.category))
const tags = new Map<string, string[]>()
const search = new Map<Topic, string>()
const categories = new Map<string,number>()
for (const item of properties) {
  const { name, demo, category } = item
  const relevant = new Set(demo.tags)
  for (const [tag, names] of recommended) if (names.includes(name)) relevant.add(tag)
  if (broad.includes(name)) for (const tag of visual) relevant.add(tag)
  tags.set(name,[...relevant])
  search.set(item,[name,item.title,item.note,category,item.value,facts[name].syntax,facts[name].alias,demo.scope].join(' ').toLowerCase())
  categories.set(category, (categories.get(category) ?? 0) + 1)
}
export const groups = Array.from(categories)
export const tagNames = [...new Set([...tags.values()].flat())].sort()
export function tagsFor(name: string) { return tags.get(name) ?? [] }
export function declarations(code: string) {
  const keys = new Set<string>()
  for (const [,prop] of code.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/(?:^|[;{])\s*([-\w]+)\s*:/g)) {
    const name = prop.startsWith('--') ? '--*' : prop.toLowerCase()
    if (topics.has(name)) keys.add(name)
  }
  return [...keys]
}
const tagLookup = new Map(tagNames.map(t=>[t.toLowerCase(),t]))
export function tagFromQuery(query:string) {
  const name = query.toLowerCase().trim().match(/^<\/?([\w-]+)\s*\/?>?$/)?.[1]
  return name ? tagLookup.get(name) : undefined
}
const priorities = new Map([...recommended].map(([key,list])=>[key,new Map(list.map((s,i)=>[s,i]))]))
export function lookup(query: string, category = '', tag = '', status = '') {
  const raw = query.toLowerCase().trim()
  const isTag = raw.startsWith('<')
  const term = isTag ? '' : raw.startsWith('--') ? '--*' : raw.replace(/\s*:.*$/, '')
  if (isTag) tag = tagFromQuery(raw) ?? raw
  const byTag = tagLookup.get(term)
  const rank = priorities.get(tag || byTag || '')
  const results: { item: Topic, rank: number }[] = []
  for (const item of properties) {
    const {name} = item
    const meta = facts[name]
    if ((category && category !== item.category) || (tag && !tagsFor(name).includes(tag)) ||
        (status && status !== meta.status)) continue
    const priority = rank?.get(name)
    const weight = name === term ? -10 : priority !== undefined ? priority :
      term && name.startsWith(term) ? 20 : term && (item.title.includes(term) || name.includes(term)) ? 30 :
      !term || (byTag && tagsFor(name).includes(byTag)) || search.get(item)!.includes(term) ? 40 : -1
    if (weight === -1) continue
    const penalty = weight < 20 ? 0 : meta.status === '标准轨道' ? 0 : ['实验','别名'].includes(meta.status) ? 1 : 2
    results.push({item, rank: weight + (term || tag ? penalty : 0)})
  }
  return results.sort((a,b)=>a.rank-b.rank).map(r=>r.item)
}
export const statuses = [...new Set(Object.values(facts).map(x => x.status))]
export function relatedNames(name: string) {
  const meta = facts[name]
  return [...new Set([meta.alias, ...meta.children ?? [], ...properties.filter(item=>facts[item.name].children?.includes(name)).map(item=>item.name)])]
    .filter((key): key is string => !!key && topics.has(key) && key !== name)
}

import { history, type History } from './history'
import { crates, modules, tips } from './guide'

type Row = [string,string,string,string,string]
export type Snapshot = { version:string, date:string, releases:[string,string][], packs:Row[][], implNames:Record<string,string[]> }
export type Detail = {
  sig:string, source:string, info:string, body:(string|{mode:string,value:string})[],
  impl?: [string,string,string[]?][], exports?:string[],
}
export const kinds: Record<string,string> = {
  crate:'库', index:'模块', fn:'函数', struct:'结构体', trait:'特征', type:'类型别名', enum:'枚举',
  variant:'枚举变体', method:'方法', tymethod:'必需方法', structfield:'字段', associatedconstant:'关联常量',
  associatedtype:'关联类型', derive:'派生宏', macro:'宏', constant:'常量', attr:'属性宏',
  attribute:'内置属性', keyword:'关键字', union:'联合体', foreigntype:'外部类型', primitive:'基本类型', traitalias:'特征别名',
}
export const modes = {
  all:'全部条目', available:'当时已稳定', stable:'当版稳定', constant:'当版支持 const', deprecated:'当版弃用',
  removed:'当版移除', restored:'当版撤销弃用', legacy:'所有移除记录', obsolete:'当前已弃用', nightly:'当前实验 API',
}
export type Mode = keyof typeof modes
export type Entry = {
  id:string, href:string, path:string, name:string, kind:string, parent:string,
  stable:string, deprecated:string, constant:string, flags:string, extra?:History,
  pack:number, slot:number, since:string, unstable:boolean, keyword:string, implQuery?:string,
}

export const href = (id:string) => '#rust/tags/' + id.replace(/\//g,'~').replace('#','@')
export const decodeId = (token:string) => token.replace(/~/g,'/').replace('@','#')
export const docUrl = (id:string,version:string) => 'https://doc.rust-lang.org/' + version + '/' + id.replace(/(#|$)/,'.html$1')
export const shortcuts: Record<string,string> = {
  std:'std/index', core:'core/index', alloc:'alloc/index', Vec:'std/vec/struct.Vec', String:'std/string/struct.String',
  Option:'std/option/enum.Option', Result:'std/result/enum.Result', HashMap:'std/collections/struct.HashMap',
  Iterator:'std/iter/trait.Iterator', '文件':'std/fs/index', '线程':'std/thread/index', '网络':'std/net/index',
  '时间':'std/time/index', '集合':'std/collections/index', '输入输出':'std/io/index', '同步':'std/sync/index',
}

function parse([id,stable,deprecated,constant,flags]:Row, pack:number,slot:number):Entry {
  const [page,anchor] = id.split('#')
  const seg = page.split('/')
  const [type,base] = seg.pop()!.split('.')
  const [member,field,,nested] = anchor?.split('.') ?? []
  const kind = nested ? 'structfield' : member || (type === 'index' && seg.length === 1 ? 'crate' : type)
  const parent = anchor ? page : kind === 'crate' ? '' :
    (base ? seg : seg.slice(0,-1)).join('/') + '/index'
  if (base) seg.push(base)
  if (member) seg.push(field.replace(/-\d+$/,''))
  if (nested) seg.push(nested)
  const path = seg.join('::')
  const name = seg[seg.length-1]
  const extra = history.get(id)
  const tip = kind === 'crate' ? crates[name] : kind === 'index' ? modules[name] :
    tips[seg.slice(-2).join('::')] || (!member && tips[name]) || ''
  return {
    id,href:href(id),path,name,kind,parent,stable,deprecated:extra?.deprecated || deprecated,constant,flags,
    extra,pack,slot,since:stable,unstable:flags.includes('u'),
    keyword:(path + ' ' + kinds[kind] + ' ' + (tip || '')).toLowerCase(),
  }
}

function compare(a:string,b:string) {
  const left=a.split('.').map(Number), right=b.split('.').map(Number)
  return left[0]-right[0] || left[1]-right[1] || left[2]-right[2]
}
const reached = (v:string|undefined, target:string) => !!v && /^\d/.test(v) && compare(v,target)<=0
export function stateAt(item:Entry, v:string) {
  if (!/^1\.\d+\.\d+$/.test(v)) return '早期版本请查发行记录'
  if (reached(item.extra?.removed,v)) return '已移除'
  if (item.unstable) return item.extra?.experiment && reached(item.extra.experiment,v) ? '实验阶段' : '无稳定版本记录'
  if (!item.since) return '无单独版本标注'
  if (!reached(item.since,v)) return '尚未稳定'
  if (reached(item.deprecated,v) && !reached(item.extra?.restored,v)) return '已弃用'
  if (item.deprecated === '?') return '弃用时间未知'
  return reached(item.constant,v) ? '已稳定 · const 可用' : '已稳定'
}

function matches(item:Entry, mode:Mode, version:string) {
  switch(mode) {
    case 'all': return true
    case 'available': return /^1\.\d+\.\d+$/.test(version) && !item.unstable && reached(item.since,version) && !reached(item.extra?.removed,version)
    case 'stable': return !item.unstable && item.since===version
    case 'constant': return !item.unstable && item.constant===version && reached(item.since,version)
    case 'deprecated': return item.deprecated===version
    case 'removed': return item.extra?.removed===version
    case 'restored': return item.extra?.restored===version
    case 'legacy': return !!item.extra?.removed
    case 'obsolete': return !!item.deprecated && item.deprecated!=='future' && !item.extra?.removed && !item.extra?.restored
    case 'nightly': return item.unstable && !item.extra?.removed
  }
}

export function guideFor(item:Entry) {
  if(item.kind==='crate') return crates[item.name]
  if(item.kind==='index' && modules[item.name]) return modules[item.name]
  return tips[item.path.split('::').slice(-2).join('::')] || (!item.id.includes('#') && tips[item.name]) || ''
}

export function intro(item:Entry) {
  const [crate,mod]=item.path.split('::')
  return guideFor(item) || modules[mod] || crates[crate]
}

export function usage(item:Entry,owner?:Entry) {
  if(item.extra?.archived) return ''
  const target=item.id.includes('#') ? owner : item
  if(!target) return ''
  if(target.kind==='primitive') return '内置类型使用 '+target.name+'，上方路径表示文档位置。'
  if(!['struct','enum','fn','type','trait','constant','union','macro'].includes(target.kind)) return ''
  return 'use '+target.path+';'
}

export function signatureTips(sig:string) {
  if (!/\bfn\b/.test(sig)) return []
  const lines:string[]=[]
  if (/\(\s*&(?:'\w+\s+)?mut self\b/.test(sig)) lines.push('以可变借用调用，调用期间需要独占访问接收者。')
  else if (/\(\s*&(?:'\w+\s+)?self\b/.test(sig)) lines.push('通过共享引用调用，无需交出接收者的所有权。')
  else if (/\(\s*(mut )?self[,)]/.test(sig)) lines.push('按值接收 self，非 Copy 值会被移动。')
  if (/-> (?:\w+::)?Result[<\s]/.test(sig)) lines.push('返回 Result。用 match 分别处理 Ok 与 Err，或用 ? 向上传播错误。')
  if (/-> Option</.test(sig)) lines.push('返回 Option。用 if let Some(x) 提取存在的值，或处理 None 分支。')
  return lines
}

export function catalog(snapshot: Snapshot) {
  const byId=new Map<string,Entry>()
  const children=new Map<string,Entry[]>()
  function add(item:Entry) {
    byId.set(item.id,item)
    const group=children.get(item.parent) ?? []
    group.push(item)
    children.set(item.parent,group)
  }
  snapshot.packs.forEach((pack,i)=>pack.forEach((row,j)=>add(parse(row,i,j))))
  for (const [id,h] of history) {
    if (h.archived && !byId.has(id)) add(parse([id,h.archived.stable,'','',h.archived.flags],-1,-1))
  }
  const items=[...byId.values()]
  for(const item of items) {
    // Rustdoc often shows the age of the underlying API, e.g. a slice
    // method on a newer type. Its public path cannot predate the owner.
    if(item.extra?.archived) continue
    let owner = byId.get(item.parent)
    while(owner) {
      if(owner.flags.includes('u')) item.unstable=true
      if(owner.flags.includes('p') && !item.flags.includes('p')) item.flags+='p'
      if(item.since && owner.stable && compare(owner.stable,item.since)>0) item.since=owner.stable
      owner = byId.get(owner.parent)
    }
  }
  const quick = Object.values(shortcuts)
  const rank = (item:Entry) => {
    const pos = quick.indexOf(item.id)
    if(pos>=0) return pos-100
    return (item.id.startsWith('std/') ? 0 : item.id.startsWith('alloc/') ? 30 : 60)
      + (item.kind==='index' ? 0 : item.id.includes('#') ? 12 : 6) + Number(item.unstable)*3
  }
  items.sort((a,b)=>rank(a)-rank(b))
  function search(term:string,mode:Mode='all',version=snapshot.version,crate='',kind='') {
    const q=term.trim().toLowerCase().replace(/\(.*\)$|!$/g,'').replace(/!$/,'').replace(/^std::arch::/,'core::arch::')
    const exact:Entry[]=[], similar:Entry[]=[], others:Entry[]=[]
    const shortcut=shortcuts[term.trim()]
    for (const item of items) {
      if (crate && !item.id.startsWith(crate+'/') && !(crate==='std' && item.id.startsWith('core/arch/'))) continue
      if (kind && item.kind!==kind) continue
      if (q && shortcut!==item.id && !item.keyword.includes(q)) continue
      if (!matches(item,mode,version)) continue
      if(shortcut===item.id) exact.unshift(item)
      else if(q && (item.name.toLowerCase()===q || item.path.toLowerCase()===q || item.path.toLowerCase().endsWith('::'+q))) exact.push(item)
      else if (q && item.name.toLowerCase().startsWith(q)) similar.push(item)
      else others.push(item)
    }
    // Keep trait impl signatures with their owning rustdoc page. One type
    // can have many different From<T> implementations with different dates.
    const impls:Entry[]=[]
    const sep=q.lastIndexOf('::')
    if (sep>0 && !kind && mode==='all') {
      const prefix=q.slice(0,sep), name=q.slice(sep+2)
      for(const [id,methods] of Object.entries(snapshot.implNames)) {
        const owner=byId.get(id)!
        if(crate && !owner.id.startsWith(crate+'/')) continue
        const path=owner.path.toLowerCase()
        if(path!==prefix && !path.endsWith('::'+prefix)) continue
        const fn=methods.find(method=>method.toLowerCase()===name)
        if(fn) impls.push({...owner,name:fn,implQuery:fn,href:owner.href+'!'+fn})
      }
      impls.sort((a,b)=>rank(a)-rank(b))
    }
    return exact.concat(impls,similar,others)
  }
  const lookup = (token?:string) => byId.get(token ? decodeId(token.split('!')[0]) : 'std/index')
  return {version:snapshot.version,date:snapshot.date,releases:snapshot.releases,items,byId,children,lookup,search}
}
export type Catalog = ReturnType<typeof catalog>

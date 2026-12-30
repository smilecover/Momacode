import { gunzipSync, strFromU8 } from 'fflate'
import { catalog, type Snapshot, type Catalog, type Entry, type Detail } from './catalog'

async function read<T>(key:string): Promise<T> {
  const response=await fetch('/rust-std/'+key+'.bin')
  if(!response.ok) throw Error('读取 Rust 文档失败')
  return JSON.parse(strFromU8(gunzipSync(new Uint8Array(await response.arrayBuffer()))))
}
let library:Promise<Catalog> | undefined
export function loadCatalog() {
  return library ??= read<Snapshot>('index').then(catalog).catch(e=>{library=undefined; throw e})
}
export const languages = { zh: '中文', both: '中英对照', en: '英文原文' }
export type Language = keyof typeof languages
type LocalizedRow = (string | [number,string][] | null)[]
type Localized = Detail & { zh?: LocalizedRow }
type Translation<T> = { rows: T[] }
const packets = new Map<number,Promise<Localized[]>>()
export async function loadDetail(item: Entry): Promise<Localized> {
  if(item.pack<0) return {sig:item.extra?.archived?.sig ?? '',info:'',body:[],source:''}
  const key=item.pack
  let packet=packets.get(key)
  if(!packet) {
    const name='docs-'+key
    packet=Promise.all([
      read<Detail[]>(name),
      read<Translation<LocalizedRow>>('zh/'+name).catch(()=>null),
    ]).then(([docs,translation])=>{
      if(!translation) packets.delete(key)
      return docs.map((doc,i)=>({...doc,zh:translation?.rows[i]}))
    }).catch(e=>{ packets.delete(key); throw e })
    if(packets.size>=4) packets.delete(packets.keys().next().value!)
    packets.set(key,packet)
  }
  return (await packet)[item.slot]
}

let releases:Promise<string[]> | undefined
let translated:Promise<Translation<string>> | undefined
export async function releaseText(index:number, language:Language) {
  let zh=''
  if(language!=='en') {
    translated ??= read<Translation<string>>('zh/releases').catch(e=>{translated=undefined; throw e})
    zh=(await translated).rows[index]
    if(language==='zh') return zh
  }
  releases ??= read<string[]>('releases').catch(e=>{releases=undefined; throw e})
  const text=(await releases)[index]
  const original=text.replace(/<a [^>]+><\/a>/g,'').replace(/^\[.+?\]: https?:\/\/.*$/gm,'')
    .replace(/\[([^\]\n]+)\](?:\(https?:\/\/[^)\n]+\)|\[[^\]\n]*\])/g,'$1')
    .replace(/\n{3,}/g,'\n\n').trim()
  return zh ? zh+'\n\n—— 英文原文 ——\n\n'+original : original
}

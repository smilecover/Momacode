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
const packets = new Map<number,Promise<Detail[]>>()
export async function loadDetail(item: Entry): Promise<Detail> {
  if(item.pack<0) return {sig:item.extra?.archived?.sig ?? '',info:'',body:[],source:''}
  const key=item.pack
  let packet=packets.get(key)
  if(!packet) {
    packet=read<Detail[]>('docs-'+key).catch(e=>{ packets.delete(key); throw e })
    if(packets.size>=4) packets.delete(packets.keys().next().value!)
    packets.set(key,packet)
  }
  return (await packet)[item.slot]
}

let releases:Promise<string[]> | undefined
export async function releaseText(index:number) {
  releases ??= read<string[]>('releases').catch(e=>{releases=undefined; throw e})
  const text=(await releases)[index]
  return text.replace(/<a [^>]+><\/a>/g,'').replace(/^\[.+?\]: https?:\/\/.*$/gm,'')
    .replace(/\[([^\]\n]+)\](?:\(https?:\/\/[^)\n]+\)|\[[^\]\n]*\])/g,'$1')
    .replace(/\n{3,}/g,'\n\n').trim()
}

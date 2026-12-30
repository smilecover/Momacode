import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { version,date,readDocs,verified } from './archive.mjs'
import { extract } from './extract.mjs'

const base = 'public/rust-std'
mkdirSync(base,{recursive:true})
writeFileSync(join(base,'LICENSE-MIT.txt'),verified('LICENSE-MIT','b71bd43a069ca0641a9ecfe585ca7b3c53b5cc1608f8b68321168698e28b5ea1'))
const changes = verified('RELEASES.md','65fa2fb257fa209e3075d747684c1a24ac13caf0825339311c00b9a84d460d14').toString('utf8')
const rows = [...changes.matchAll(/^Version ([\w.-]+) +\((\d{4}-\d\d-\d\d)\)\n=+/gm)]
const releases = rows.map(([title,v,d],i)=>{
  const start=rows[i].index+title.length
  const end=rows[i+1]?.index ?? changes.length
  return [v,d,changes.slice(start,end).trim()]
})
if(releases[0][0]!==version || releases[0][1]!==date || releases.at(-1)[0]!=='0.1') throw Error('Incomplete Rust version history')
const entries = []
let total = 0
const write = (file,data) => {
  const bytes=gzipSync(JSON.stringify(data),{level:9})
  total+=bytes.length
  writeFileSync(join(base,file+'.bin'),bytes)
}
write('releases',releases.map(r=>r[2]))
await readDocs((path,html)=>entries.push(...extract(path,html)))
entries.sort((a,b)=>a.index[0]<b.index[0]?-1:1)
const seen=new Set()
const implNames={}
const packs=[]
let size=0, data=[], index=[]
function flush() {
  if(!data.length) return
  write('docs-'+packs.length,data)
  packs.push(index)
  data=[];index=[];size=0
}
for(const item of entries){
  if(seen.has(item.index[0])) throw Error('Duplicate address '+item.index[0])
  seen.add(item.index[0])
  if(item.detail.impl) {
    const names=new Set()
    for(const [,,methods] of item.detail.impl) {
      for(const sig of methods??[]) {
        const method=sig.match(/\bfn (\w+)/)?.[1]
        if(method) names.add(method)
      }
    }
    if(names.size) implNames[item.index[0]]=[...names]
  }
  const next=JSON.stringify(item.detail).length
  if(size+next>640000) flush()
  size+=next
  data.push(item.detail)
  index.push(item.index)
}
flush()
write('index',{version,date,releases:releases.map(([v,d])=>[v,d]),packs,implNames})
console.log({version,date,releases:releases.length,entries:entries.length,packs:packs.length,total})

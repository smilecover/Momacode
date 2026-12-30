import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { runnerImport } from 'vite'
import { date, version } from './rust-std/archive.mjs'
import { chinese } from './rust-std/chinese.mjs'

const {module:{catalog,decodeId,docUrl,stateAt,intro,kinds,shortcuts}}=await runnerImport('./src/rust-std/catalog.ts')
const dir='public/rust-std/'
const read=name=>JSON.parse(gunzipSync(readFileSync(dir+name+'.bin')))
const snapshot=read('index')
const book=catalog(snapshot)
assert.equal(book.version,version)
assert.deepEqual(book.releases[0],[version,date])
assert.equal(book.releases.at(-1)[0],'0.1')
assert.equal(book.releases.length,159)
const versions=new Set(book.releases.map(([v])=>v))
const notes=read('releases')
assert.equal(versions.size,notes.length)
assert.ok(notes.every(text=>text.trim()))
for(let i=0;i<=Number(version.split('.')[1]);i++) assert.ok(versions.has('1.'+i+'.0'))

const docs=new Map()
let blocks=0,impls=0
assert.equal(readdirSync(dir).filter(n=>n.startsWith('docs-')).length,snapshot.packs.length)
for(const [i,pack] of snapshot.packs.entries()) {
  const packet=read('docs-'+i)
  assert.equal(packet.length,pack.length)
  pack.forEach(([id],j)=>{
    const doc=packet[j]
    assert.ok(!docs.has(id),id)
    docs.set(id,doc)
    assert.ok(Array.isArray(doc.body) && typeof doc.sig==='string',id)
    for(const part of doc.body) {
      if(typeof part==='string') assert.ok(!part.includes('\u0001'),id)
      else {
        assert.ok(['rust','text','compile_fail','should_panic','ignore','no_run'].includes(part.mode),id)
        blocks++
      }
    }
    impls+=doc.impl?.length??0
    assert.equal(book.byId.get(id).pack,i)
    assert.equal(book.byId.get(id).slot,j)
  })
}
for(const item of book.items){
  const {id,stable,constant,deprecated,extra}=item
  assert.equal(decodeId(item.href.slice('#rust/tags/'.length)),id)
  assert.ok(kinds[item.kind] && item.name && intro(item),id)
  assert.ok(!item.parent || book.byId.has(item.parent),id)
  assert.ok(!extra?.replacement || book.byId.has(extra.replacement),id)
  assert.equal(!!extra?.archived,!docs.has(id))
  for (const v of [stable,constant,deprecated,extra?.experiment,extra?.removed,extra?.restored]) {
    if(v && !['unstable','?','future'].includes(v)) assert.ok(versions.has(v),id+' '+v)
  }
}
assert.equal(docs.size,53170)
chinese()
assert.ok(impls>=75000 && blocks>=19000)
for (const [q,id] of Object.entries(shortcuts)) assert.equal(book.search(q)[0].id,id)
const top=q=>book.search(q)[0]
const push=top('Vec::push')
assert.equal(push.id,'std/vec/struct.Vec#method.push')
assert.equal(docUrl(push.id,version),'https://doc.rust-lang.org/'+version+'/std/vec/struct.Vec.html#method.push')
assert.match(docs.get(push.id).source,/^alloc\//)
assert.ok(docs.get(push.id).body.some(p=>p.value?.includes('vec.push(3)')))
assert.equal(top('Vec::new').constant,'1.39.0')
assert.equal(top('Iterator::map').id,'std/iter/trait.Iterator#method.map')
assert.equal(top('Arc::clone').href,'#rust/tags/std~sync~struct.Arc!clone')
assert.equal(book.lookup(top('String::from').href.split('/').at(-1)).id,'std/string/struct.String')
assert.ok(top('OpenOptionsExt::access_mode').flags.includes('p'))
assert.equal(top('println!').kind,'macro')
assert.equal(top('std::arch::x86_64::_mm_add_epi32').id,'core/arch/x86_64/fn._mm_add_epi32')
assert.equal(top('std::io::Error::other').stable,'1.74.0')
assert.equal(top('OnceLock').since,'1.70.0')
assert.equal(stateAt(top('OnceLock'),'1.69.0'),'尚未稳定')
assert.equal(top('std::mem::uninitialized').deprecated,'1.39.0')
assert.equal(top('std::mem::uninitialized').extra?.removed,undefined)
assert.equal(top('std::char::from_digit').deprecated,'future')
assert.equal(stateAt(top('std::env::home_dir'),'1.86.0'),'已弃用')
assert.equal(stateAt(top('std::env::home_dir'),'1.87.0'),'已稳定')
assert.equal(book.search('home_dir','restored','1.87.0')[0].id,'std/env/fn.home_dir')
assert.equal(book.search('drop_in_place','removed','1.89.0','std').length,1)
assert.equal(stateAt(top('std::intrinsics::drop_in_place'),'1.89.0'),'已移除')
assert.equal(book.search('','removed','1.94.1').length,2)
assert.equal(book.search('std::intrinsics::drop_in_place','available','1.89.0').length,0)
assert.ok(book.search('split_once','stable','1.101.0').some(i=>i.id==='std/primitive.slice#method.split_once'))
assert.ok(book.byId.get('std/vec/struct.Vec#method.get').flags.includes('d'))
assert.ok(book.byId.get('std/ops/struct.Range#structfield.start'))
assert.ok(book.byId.get('std/os/windows/fs/trait.OpenOptionsExt2#tymethod.freeze_last_access_time').unstable)
console.log('Rust',version,docs.size,'entries,',impls,'implementations,',blocks,'examples/text blocks,',versions.size,'releases')

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { ChevronRight, Copy, FileCode2 } from '@lucide/vue'
import { loadDetail, type Language } from '../rust-std'
import { docUrl, guideFor, href, intro, kinds, shortcuts, signatureTips, stateAt, usage, type Catalog, type Entry } from '../rust-std/catalog'
import RustExternal from './RustExternal.vue'

const {book,item,version,method,language}=defineProps<{book:Catalog,item:Entry,version:string,method?:string,language:Language}>()
const data=shallowRef<Awaited<ReturnType<typeof loadDetail>>>()
const failed=ref(false)
async function read() {
  failed.value=false
  try {data.value=await loadDetail(item)}
  catch {failed.value=true}
}
void read()
const owner=book.byId.get(item.parent)
const importLine=usage(item,owner)
const equivalents=['std','core','alloc']
  .map(crate=>book.byId.get(item.id.replace(/^[^/]+/,crate)))
  .filter((other):other is Entry=>!!other && other!==item && !other.extra?.archived)
const children=book.children.get(item.id==='std/arch/index'?'core/arch/index':item.id) ?? []
const childQuery=ref('')
const childLimit=ref(24)
const filtered=computed(()=>children.filter(c=>c.name.toLowerCase().includes(childQuery.value.toLowerCase())))
const implQuery=ref(method || '')
const implList=computed(()=>{
  const query=implQuery.value.toLowerCase()
  const list=data.value?.impl ?? []
  if(!query) return list
  const exact=list.filter(([,,members])=>members?.some(sig=>sig.match(/\bfn (\w+)/)?.[1].toLowerCase()===query))
  return exact.length ? exact : list.filter(([s,,members])=>[s,...members??[]].join(' ').toLowerCase().includes(query))
})
const sigHints=computed(()=>signatureTips(data.value?.sig ?? ''))
const sourceCrate=computed(()=>data.value?.source.split('/')[0])
const origin = item.path.split('::')[0]
const replacement=item.extra?.replacement && book.byId.get(item.extra.replacement)
const deprecated = item.deprecated==='future' ? '计划弃用' : item.deprecated==='?' ? '已弃用 · 时间未知' : item.deprecated || '无弃用标注'
const stable = item.stable || (item.unstable?'未稳定':'未单独标注')
const translated=computed(()=>language!=='en' && !!data.value?.zh)
const parallel=computed(()=>translated.value && language==='both')
function prose(original:string, index:number) {
  const text=data.value?.zh?.[index]
  return translated.value && typeof text==='string' ? text : original
}
function comments(index:number) {
  const lines=data.value?.zh?.[index]
  return translated.value && Array.isArray(lines) ? lines : []
}
const exampleModes: Record<string,string> = {
  rust:'Rust 示例', text:'示意文本', ignore:'忽略测试的示例', no_run:'仅编译示例',
  should_panic:'预期触发 panic', compile_fail:'预期编译失败',
}
const copied=ref(-1)
const copyFailed=ref(false)
async function copy(value:string, id:number) {
  try {
    await navigator.clipboard.writeText(value)
    copied.value=id
    copyFailed.value=false
    setTimeout(()=>{if(copied.value===id) copied.value=-1},1800)
  } catch {copyFailed.value=true}
}
</script>

<template>
  <article class="guide-detail">
    <section class="guide-description panel">
      <div class="rust-crumbs">
        <a v-if="owner" :href="owner.href">{{ owner.path }}</a><ChevronRight v-if="owner" />
        <span>{{ kinds[item.kind] }}</span>
        <b v-if="item.flags.includes('s')">unsafe</b><b v-if="item.flags.includes('p')">平台限制</b>
        <b v-if="item.flags.includes('d')">Deref 转发</b>
        <b v-if="item.unstable">实验 API</b>
        <b v-if="item.extra?.removed">历史路径</b>
        <RustExternal v-if="!item.extra?.archived" :url="docUrl(item.id,book.version)">官方原文</RustExternal>
      </div>
      <h2><code>{{ item.path }}{{ item.kind==='macro'?'!':'' }}</code></h2>
      <p class="guide-purpose"><small v-if="!item.extra && !guideFor(item)">所属库导读 · </small>{{ item.extra?.note || intro(item) }}</p>
      <div v-if="item.kind==='crate'" class="rust-links">
        <a v-for="(id,name) in shortcuts" :key="name" :href="href(id)">{{ name }}</a>
      </div>
      <div class="rust-facts">
        <div><span>稳定引入</span><strong>{{ stable }}</strong></div>
        <div><span>const 稳定</span><strong>{{ item.constant==='unstable'?'尚未稳定':item.constant || '无标注' }}</strong></div>
        <div><span>弃用</span><strong>{{ deprecated }}</strong></div>
        <div><span>移除</span><strong>{{ item.extra?.removed || (item.extra?.archived?'未公布':'仍收录') }}</strong></div>
      </div>
      <p class="rust-state"><strong>{{ version }} · {{ stateAt(item,version) }}</strong>
        <span v-if="item.extra?.experiment">实验引入 {{ item.extra.experiment }}</span>
        <span v-if="item.extra?.restored">{{ item.extra.restored }} 撤销弃用</span>
        <span v-if="item.since && item.since!==item.stable">所在路径最早 {{ item.since }}</span>
        <span v-if="!item.stable && owner?.stable">上级条目自 {{ owner.stable }} 稳定</span>
        <a v-if="replacement" :href="replacement.href">替代用法 {{ replacement.path }}</a>
        <RustExternal v-if="item.extra" :url="item.extra.evidence">变更依据</RustExternal>
      </p>
      <details class="rust-help">
        <summary>版本如何判定 · 正文对应 {{ book.version }}</summary>
        <p>稳定引入指 rustdoc 标注的首个稳定版本。const 表示何时能在常量上下文使用。被弃用的接口可能仍可调用，移除只记录有明确依据的旧路径。</p>
        <p>按稳定时间与上级路径的较晚版本估算可用性。转发方法显示原方法时间。筛选不还原历史签名、平台、特性门控或 edition。早期版本、未标注项、隐藏接口和实验历史可能不完整，建议结合发行说明核实。</p>
        <RustExternal v-if="/^1\.\d+\.\d+$/.test(version)" :url="'https://doc.rust-lang.org/'+version+'/std/'">打开 {{ version }} 标准库</RustExternal>
        <RustExternal url="https://github.com/rust-lang/rust/blob/1.101.0/RELEASES.md">发行说明原文</RustExternal>
      </details>
      <template v-if="data">
        <div class="rust-ownership">
          <FileCode2 />文档归属 {{ origin }}
          <span v-if="sourceCrate">源码 {{ sourceCrate }}</span>
          <RustExternal v-if="data.source" :url="'https://doc.rust-lang.org/'+book.version+'/src/'+data.source">查看源码</RustExternal>
          <a v-for="other in equivalents" :key="other.id" :href="other.href">对照 {{ other.path.split('::')[0] }}</a>
        </div>
        <p v-if="importLine" class="rust-hint"><code>{{ importLine }}</code></p>
        <p v-if="language!=='en' && !data.zh && item.pack>=0" role="alert">中文文档暂时无法读取，正在显示英文原文。<button @click="read">重试</button></p>
        <p v-if="data.info" class="guide-caution">{{ prose(data.info,0) }}<span v-if="parallel" lang="en" class="rust-original">{{ data.info }}</span></p>
        <p v-if="item.flags.includes('s')" class="guide-caution">调用前请对照原文核实所有安全条件。仅添加 unsafe 块无法保证代码安全。</p>
        <pre v-if="data.sig" class="rust-signature">{{ data.sig }}</pre>
        <p v-for="hint in sigHints" :key="hint" class="rust-hint">{{ hint }}</p>
      </template>
      <details v-if="children.length" class="rust-members" :open="['index','crate'].includes(item.kind)">
        <summary>{{ ['index','crate'].includes(item.kind)?'下级模块与条目':'成员与方法' }} · {{ children.length }}</summary>
        <input v-if="children.length>24" v-model.trim="childQuery" type="search" placeholder="筛选成员" aria-label="筛选成员" @input="childLimit=24">
        <div class="rust-links">
          <a v-for="child in filtered.slice(0,childLimit)" :key="child.id" :href="child.href" :title="kinds[child.kind]+' · '+(child.since||'未标注')">
            {{ child.name }}<span v-if="child.kind==='index'">::</span><span v-if="child.kind==='macro'">!</span>
          </a>
          <button v-if="filtered.length>childLimit" @click="childLimit+=48">继续显示 · 余 {{ filtered.length-childLimit }}</button>
          <span v-if="!filtered.length">无匹配项</span>
        </div>
      </details>
      <details v-if="data?.exports?.length" class="rust-members">
        <summary>重导出 · {{ data.exports.length }}</summary>
        <pre v-for="s in data.exports" :key="s">{{ s }}</pre>
      </details>
      <details v-if="data?.impl?.length" class="rust-members" :open="!!method">
        <summary>特征实现 · {{ data.impl.length }}{{ method ? ' · 匹配 '+method : '' }}</summary>
        <input v-model.trim="implQuery" type="search" aria-label="筛选实现" placeholder="按 trait 或方法名查实现">
        <details v-for="([sig,since,members],i) in implList" :key="sig+i" :open="!!method && i<3">
          <summary><code>{{ sig }}</code> {{ since || '版本未标注' }}</summary>
          <pre v-for="s in members" :key="s">{{ s }}</pre>
          <p v-if="!members?.length">未列出独立方法。</p>
        </details>
        <span v-if="!implList?.length">无匹配项</span>
      </details>
    </section>
    <section v-if="data?.body.length" class="guide-description panel rust-body">
      <div class="rust-crumbs">Rust {{ book.version }} · {{ translated ? '中文参考译文（含机器翻译）' : '官方英文原文' }} · 示例保留原样</div>
      <template v-for="(part,i) in data.body" :key="i">
        <template v-if="typeof part==='string'">
          <component :is="part.startsWith('## ')?'h3':'p'">
            <template v-for="(word,j) in prose(part,i+1).replace(/^## /,'').split('\u0060')" :key="j"><code v-if="j%2">{{ word }}</code><template v-else>{{ word }}</template></template>
            <span v-if="parallel && part!==prose(part,i+1)" lang="en" class="rust-original">
              <template v-for="(word,j) in part.replace(/^## /,'').split('\u0060')" :key="j"><code v-if="j%2">{{ word }}</code><template v-else>{{ word }}</template></template>
            </span>
          </component>
        </template>
        <div v-else class="guide-static">
          <div><span>{{ exampleModes[part.mode] }}</span>
            <button @click="copy(part.value,i)"><Copy />{{ copied===i?'已复制':'复制' }}</button>
          </div>
          <pre>{{ part.value }}</pre>
          <details v-if="comments(i+1).length" class="rust-comments">
            <summary>查看注释译文</summary>
            <p v-for="[line,note] in comments(i+1)" :key="line"><span>第 {{ line }} 行</span>{{ note }}</p>
          </details>
          <small v-if="copyFailed">剪贴板不可用，可选中示例手动复制。</small>
        </div>
      </template>
    </section>
    <p v-else-if="data && !item.extra?.archived" class="rust-hint">此条目在当前文档中没有单独的说明。可查看上级条目或源码。</p>
    <p v-if="failed" role="alert">文档加载失败。<button @click="read">重试</button></p>
    <p v-else-if="!data" role="status">读取条目…</p>
    <footer>The Rust Project Contributors · MIT · 文档快照 {{ book.version }}</footer>
  </article>
</template>

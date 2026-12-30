<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { ArrowLeft, ChevronDown, History, Layers, ListFilter, Search, X } from '@lucide/vue'
import { languages, loadCatalog, releaseText, type Language } from '../rust-std'
import { kinds, modes, type Catalog, type Mode } from '../rust-std/catalog'
import RustArticle from './RustArticle.vue'
import RustExternal from './RustExternal.vue'
import './handbook.css'
import './rust-book.css'

const props=defineProps<{selected?:string}>()
const book=shallowRef<Catalog>()
const error=ref(false)
const term=ref('')
const scope=ref('')
const kind=ref('')
const version=ref('')
const mode=ref<Mode>('all')
const expanded=ref(false)
const showNotes=ref(false)
const notes=ref('')
const language=ref<Language>('zh')
const preference='momacode:rust-doc-language'
try {
  const saved=localStorage.getItem(preference)
  if(saved==='en'||saved==='both') language.value=saved
} catch { /* Storage can be disabled. */ }
watch(language,value=>{try { localStorage.setItem(preference,value) } catch { /* Session only. */ }})
const limit=ref(50)
const rail=ref<HTMLElement>()
const item=computed(()=>book.value?.lookup(props.selected))
const results=computed(()=>book.value?.search(term.value,mode.value,version.value,scope.value,kind.value) ?? [])
const release=computed(()=>book.value?.releases.findIndex(([v])=>v===version.value) ?? -1)
async function init() {
  error.value=false
  try {
    const data=await loadCatalog()
    version.value=data.version
    book.value=data
  } catch { error.value=true }
}
void init()
function reset(){
  mode.value='all'
  term.value=scope.value=kind.value=''
}
function changeVersion() {
  if (!/^1\.\d+\.\d+$/.test(version.value)) {
    showNotes.value=true
    mode.value='all'
  } else if (!term.value && ['all','legacy','obsolete','nightly'].includes(mode.value)) {
    mode.value='stable'
  }
  expanded.value=true
}
function goFirst() {
  if (results.value[0]) {
    location.hash=results.value[0].href
    expanded.value=false
  }
}
watch(results,()=>{ limit.value=50; rail.value?.scrollTo(0,0) })
watch(()=>props.selected,()=>{ expanded.value=showNotes.value=false })
watch([showNotes,release,language],async ([open,i,lang],_,onCleanup)=>{
  if(!open || i<0) return
  let active=true
  onCleanup(()=>{active=false})
  notes.value=''
  try {
    const value=await releaseText(i,lang)
    if(active) notes.value=value
  } catch { if(active) notes.value='未能读取发行记录，收起后可重试。' }
})
</script>

<template>
  <section class="handbook rust-book">
    <div class="guide-top">
      <a href="#rust/catalog" aria-label="返回课程"><ArrowLeft />课程目录</a>
      <h1>Rust 标准库</h1>
      <span v-if="book" class="rust-edition">文档 {{ book.version }} · {{ book.date }}</span>
      <div class="guide-languages" role="group" aria-label="文档语言">
        <button v-for="(label,id) in languages" :key="id" :aria-pressed="language===id" @click="language=id">{{ label }}</button>
      </div>
    </div>
    <p v-if="error" role="alert">无法读取标准库索引。<button class="secondary" @click="init">重新加载</button></p>
    <p v-else-if="!book" role="status">正在读取离线索引…</p>
    <template v-else>
      <div class="rust-versions panel">
        <label><History />对照版本
          <select v-model="version" aria-label="对照 Rust 版本" @change="changeVersion">
            <option v-for="[v,d] in book.releases" :key="v" :value="v">{{ v }} · {{ d }}</option>
          </select>
        </label>
        <button v-for="m in (['available','stable','deprecated','removed'] as const)" :key="m"
          :aria-pressed="mode===m" @click="mode=mode===m?'all':m; expanded=true">{{ modes[m] }}</button>
        <button :aria-expanded="showNotes" @click="showNotes=!showNotes">发行记录<ChevronDown /></button>
      </div>
      <section v-if="showNotes" class="rust-notes panel">
        <div><h3>Rust {{ version }} · {{ book.releases[release][1] }}</h3>
          <RustExternal v-if="/^1\.\d+\.\d+$/.test(version)" :url="'https://doc.rust-lang.org/'+version+'/std/'">该版标准库</RustExternal>
          <button aria-label="关闭记录" @click="showNotes=false"><X /></button>
        </div>
        <p>Rust 发行说明 · 共 {{ book.releases.length }} 版。{{ language==='en'?'英文原文':'中文为辅助翻译，可切换英文原文核对。' }}</p>
        <pre :key="version" tabindex="0">{{ notes || '读取中…' }}</pre>
      </section>
      <div class="guide-layout">
        <aside class="panel guide-rail" :class="{expanded}">
          <button class="guide-toggle" :aria-expanded="expanded" @click="expanded=!expanded">
            <Search />{{ term || '搜索与筛选' }}<span>{{ results.length }} 项</span><ChevronDown />
          </button>
          <div class="guide-filters">
            <label><Search /><input v-model="term" aria-label="搜索标准库" placeholder="Vec::push、文件、路径" @keydown.enter="goFirst">
              <button v-if="term" aria-label="清空" @click="term=''"><X /></button>
            </label>
            <div class="rust-scope">
              <button v-for="s in ['','std','core','alloc']" :key="s" :aria-pressed="s===scope" @click="scope=s">{{ s || '全部库' }}</button>
            </div>
            <label><Layers /><select v-model="kind" aria-label="API 类型">
              <option value="">全部类型</option>
              <option v-for="(name,id) in kinds" :key="id" :value="id">{{ name }}</option>
            </select><ChevronDown /></label>
            <label><ListFilter /><select v-model="mode" aria-label="版本变化">
              <option v-for="(name,id) in modes" :key="id" :value="id">{{ name }}</option>
            </select><ChevronDown /></label>
            <div class="rust-count"><span>{{ results.length.toLocaleString() }} 项</span><button @click="reset">清除筛选</button></div>
          </div>
          <div ref="rail" class="guide-list" role="navigation" aria-label="标准库查询结果">
            <a v-for="entry in results.slice(0,limit)" :key="entry.href" :href="entry.href" :aria-current="entry.id===item?.id?'page':undefined"
              @click="expanded=showNotes=false">
              <code>{{ entry.name }}{{ entry.kind==='macro'?'!':'' }}</code>
              <span v-if="entry.implQuery">相关实现</span>
              <span v-else>{{ kinds[entry.kind] }} · {{ entry.extra?.removed?'已移除':entry.unstable?'实验':entry.since || '未标注' }}</span>
              <small>{{ entry.path }}</small>
            </a>
            <button v-if="results.length>limit" class="rust-more" @click="limit+=50">再显示 50 项</button>
            <div v-if="!results.length" class="guide-empty">
              没有符合条件的条目。<br><button @click="showNotes=true">查看 {{ version }} 发行记录</button>
              <br><button @click="reset">清除筛选</button>
            </div>
          </div>
        </aside>
        <RustArticle v-if="item" :key="selected || item.id" :book="book" :item="item" :version="version" :language="language" :method="selected?.split('!')[1]" />
        <div v-else class="guide-description panel">没有找到该路径。<a href="#rust/tags">返回标准库首页</a></div>
      </div>
    </template>
  </section>
</template>

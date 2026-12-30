<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, CodeXml, ListFilter, Palette, Search, Tags, X } from '@lucide/vue'
import { declarations, example, facts, groups, lookup, properties, propertyLink, relatedNames, statuses, tagFromQuery, tagNames, tagsFor, topics } from '../css-handbook'
import { guidance } from '../css-tag-help'
import { lessons, link, study } from '../study'
import Playground from './Playground.vue'
import { valuesFor } from '../css-handbook/values'
import './classroom.css'
import './handbook.css'
import './properties.css'

const props = defineProps<{ selected?: string }>()
const query = ref('')
const category = ref('')
const tag = ref('')
const status = ref('')
const expanded = ref(false)
const list = ref<HTMLElement>()
const field = ref<HTMLInputElement>()
const allTags = ref(false)
const last = study.value.last
const back = last ? 'lesson/' + last : 'catalog'
const filtered = computed(() => lookup(query.value, category.value, tag.value, status.value))
const current = computed(() => topics.get(props.selected ?? '') ?? (props.selected?.startsWith('@') ? filtered.value[0] : undefined) ?? properties[0])
const meta = computed(() => facts[current.value.name])
const sample = computed(() => example(current.value))
const editor = ref<InstanceType<typeof Playground>>()
const choices = computed(() => valuesFor(current.value))
const declarationLine = (value:string) => '\n  ' + (current.value.name === '--*' ? '--accent' : current.value.name) + ': ' + value + ';\n'
const activeChoice = computed(() => {
  const code = study.value.drafts[sample.value.id] ?? sample.value.code
  return choices.value.find(value => code.split(declarationLine(value)).length === 2)
})
function tryValue(value:string) {
  if (activeChoice.value && activeChoice.value !== value) {
    editor.value?.replaceDeclaration(declarationLine(activeChoice.value), declarationLine(value))
  }
}
const supported = computed(() => CSS.supports(sample.value.declaration.slice(0,-1)))
const related = computed(() => relatedNames(current.value.name))
const positions = computed(() => filtered.value.includes(current.value) ? filtered.value : properties)
const index = computed(() => positions.value.indexOf(current.value))
const prev = computed(() => positions.value[index.value - 1])
const next = computed(() => positions.value[index.value + 1])
const matching = lessons.value.map(lesson => ({lesson, keys:declarations(lesson.code + '\n' + lesson.css?.solution)}))
const classes = computed(() => matching.filter(x => x.keys.includes(current.value.name)).slice(0,4))
const hints = computed(() => tagsFor(current.value.name))
const activeTag = computed(() => tagFromQuery(query.value) ?? tag.value)
const tagHint = computed(() => hints.value.includes(activeTag.value) && guidance[activeTag.value])
const browsers = ['Chrome','Firefox','Safari','安卓 Chrome','iOS Safari']
const hasFilter = computed(() => !!(query.value || category.value || tag.value || status.value))
const grouped = computed(() => !query.value && !tag.value && !category.value)
const needsContext = computed(() => ['语音媒体','多栏与分页','空间布局草案'].includes(current.value.category) || current.value.name.startsWith('view-transition-'))

function showActive() {
  const panel = list.value
  const item = panel?.querySelector<HTMLElement>('[aria-current]')
  if (!item || !panel) return
  const top = item.getBoundingClientRect().top - panel.getBoundingClientRect().top
  if (top < 0 || top + item.offsetHeight > panel.clientHeight) panel.scrollTop += top - panel.clientHeight / 2
}
function reset() {
  query.value = category.value = tag.value = status.value = ''
}
function first(close = true) {
  if (!filtered.value.length) return
  if (close) expanded.value = false
  location.hash = propertyLink(filtered.value[0].name)
}
function filterTag(name: string) {
  reset()
  tag.value = name
  first()
}
async function toggle() {
  expanded.value = !expanded.value
  if (!expanded.value) return
  await nextTick()
  showActive()
  field.value?.focus({preventScroll:true})
}
watch(() => props.selected, name => {
  if (name?.startsWith('@')) {
    reset()
    if (tagNames.includes(name.slice(1))) tag.value = name.slice(1)
  } else if (!name || !filtered.value.some(item => item.name === name)) {
    // A deep link or global search may point outside the active tag/category.
    reset()
  }
}, {immediate:true})
watch(current, () => {
  allTags.value = false
  nextTick(showActive)
})
watch(filtered, () => { if (list.value) list.value.scrollTop = 0 })
onMounted(showActive)
</script>

<template>
  <section class="handbook property-book" data-language="css">
    <div class="guide-top">
      <a :href="link(back)" aria-label="返回课程"><ArrowLeft />{{ last ? '返回课堂' : '课程目录' }}</a>
      <span class="guide-divider"></span>
      <h1>CSS 属性手册</h1>
      <span class="property-total">{{ properties.length }} 项</span>
      <a class="property-html" href="#html/tags">HTML 标签<ChevronRight /></a>
    </div>
    <div class="guide-layout">
      <aside class="panel guide-rail" :class="{expanded}" @keydown.esc="expanded = false">
        <button class="guide-toggle" :aria-expanded="expanded" @click="toggle">
          <Search />{{ query || (tag && '<' + tag + '>') || category || status || '查属性或按标签筛选' }}
          <span>{{ filtered.length }} 项</span><ChevronDown />
        </button>
        <div class="guide-filters">
          <label><Search /><input ref="field" v-model="query" placeholder="属性、中文或 <img>" aria-label="搜索 CSS 属性" @keydown.enter="first()">
            <button v-if="query" title="清空搜索" @click.prevent="query = ''"><X /></button>
          </label>
          <label><Tags /><select v-model="tag" aria-label="按标签查属性" @change="first(false)">
            <option value="">全部标签</option>
            <option v-for="key in tagNames" :key="key" :value="key">&lt;{{ key }}&gt;</option>
          </select><ChevronDown /></label>
          <label><ListFilter /><select v-model="category" aria-label="属性分类" @change="first(false)">
            <option value="">全部分类</option>
            <option v-for="[name, count] in groups" :key="name" :value="name">{{ name }} · {{ count }}</option>
          </select><ChevronDown /></label>
          <div class="property-count">
            <select v-model="status" aria-label="规范状态" @change="first(false)">
              <option value="">全部状态</option>
              <option v-for="key in statuses" :key="key">{{ key }}</option>
            </select>
            <span>{{ filtered.length }} 项</span>
            <button v-if="hasFilter" @click="reset">重置</button>
          </div>
        </div>
        <div ref="list" class="guide-list">
          <template v-for="(item,i) in filtered" :key="item.name">
            <h3 v-if="grouped && filtered[i-1]?.category !== item.category">{{ item.category }}</h3>
            <a :aria-current="item === current ? 'page' : undefined" :href="propertyLink(item.name)" @click="expanded=false">
              <code>{{ item.name }}</code><span>{{ item.title }}</span>
            </a>
          </template>
          <div v-if="!filtered.length" class="guide-empty">
            <p>当前筛选没有结果。</p><button @click="reset">查看全部属性</button>
          </div>
        </div>
      </aside>
      <article :key="current.name" class="guide-detail">
        <div class="panel guide-description">
          <div class="guide-meta">
            <span><Palette />{{ current.category }}<small :class="{caution:meta.status !== '标准轨道'}">{{ meta.status }}</small></span>
            <div>
              <a v-if="prev" :href="propertyLink(prev.name)" aria-label="上一项"><ChevronLeft /></a>
              {{ index+1 }} / {{ positions.length }}
              <a v-if="next" :href="propertyLink(next.name)" aria-label="下一项"><ChevronRight /></a>
            </div>
          </div>
          <h2><code>{{ current.name }}</code>{{ current.title }}</h2>
          <p class="guide-purpose">{{ current.note }}</p>
          <div class="declaration">
            <code>{{ sample.declaration }}</code>
            <span :class="{unsupported:!supported}">{{ supported ? '当前内核识别此写法' : '当前内核未识别此写法' }}</span>
          </div>
          <h3>常用标签与生效条件</h3>
          <div class="property-tags">
            <button v-for="name in hints.slice(0, allTags ? undefined : 8)" :key="name" :aria-pressed="tag===name" :title="'反查 ' + name + ' 的常用属性'" @click="filterTag(name)">&lt;{{ name }}&gt;</button>
            <button v-if="hints.length>8" :aria-expanded="allTags" @click="allTags=!allTags">{{ allTags ? '收起' : '+' + (hints.length-8) }}</button>
          </div>
          <p>{{ current.demo.scope }}</p>
          <p v-if="tagHint" class="property-tip"><strong>&lt;{{ activeTag }}&gt;</strong>{{ tagHint }}</p>
          <p class="property-tip"><strong>使用提醒</strong>{{ current.demo.tip }}</p>
          <details class="property-reference">
            <summary>语法、初始值与浏览器支持<ChevronDown /></summary>
            <dl>
              <template v-if="meta.applies"><dt>规范适用对象</dt><dd>{{ meta.applies }}</dd></template>
              <template v-if="meta.syntax"><dt>取值语法</dt><dd><code>{{ meta.syntax }}</code></dd></template>
              <dt>初始值</dt><dd>{{ meta.initial ?? '数据源未给出统一初始值' }}</dd>
              <dt>默认继承</dt><dd>{{ meta.inherit ?? '未记录' }}</dd>
            </dl>
            <div v-if="related.length" class="property-tags">
              关联属性
              <a v-for="name in related" :key="name" :href="propertyLink(name)" @click="reset">{{ name }}</a>
            </div>
            <p>竖线表示选一，双竖线表示可任选一项或多项，双与号表示各项都要。问号表示可省略，星号可重复零次或更多次，加号至少一次，井号用逗号分组。尖括号是值的类型或其他属性的语法。</p>
            <p>常用全局值中，initial 取初始值，inherit 取父元素的计算值，unset 按是否继承决定，revert 回退当前来源，revert-layer 回退当前层。</p>
            <div v-if="meta.browsers" class="support-grid">
              <span v-for="(v,i) in meta.browsers" :key="browsers[i]">{{ browsers[i] }}<b>{{ v }}</b></span>
            </div>
            <p v-else>没有独立兼容性记录，可用 @supports 给新特性添加增强样式。</p>
            <p>标签列举常见用法，实际效果还取决于元素生成的盒子和上下文。版本为属性级支持记录，具体取值可能更晚实现。语法检测针对原始示例。</p>
            <p>离线资料来自 W3C Webref CSS 8.8.4、MDN Data 2.39.0 与 BCD 8.1.14。<a v-if="meta.source" :href="meta.source" target="_blank" rel="noopener noreferrer">查看原始定义 ↗</a></p>
          </details>
        </div>
        <div class="guide-code-title"><CodeXml /><h3>动手试试</h3><span>CSS 可编辑 · 独立保存草稿</span></div>
        <p v-if="!supported || needsContext" class="guide-task">{{ !supported ? '当前内核可能忽略这条声明。' : '' }}{{ needsContext ? '该效果可能需要打印、语音、空间设备或视图切换环境。' : '' }}预览保留基础样式，方便对比。</p>
        <div v-if="choices.length > 1 && supported" class="property-tags property-values">
          <span>{{ activeChoice ? '切换取值' : '已自定义声明，恢复示例后可切换取值' }}</span>
          <button v-for="v in choices" :key="v" :aria-pressed="v === activeChoice" :disabled="!activeChoice" @click="tryValue(v)">{{ v }}</button>
        </div>
        <Playground ref="editor" :lesson="sample" example />
        <div v-if="classes.length" class="guide-related">
          <strong>相关课时</strong>
          <a v-for="{lesson} in classes" :key="lesson.id" :href="link('lesson/'+lesson.id)">{{ lesson.title }}<ChevronRight /></a>
        </div>
        <div class="guide-turn">
          <a v-if="prev" :href="propertyLink(prev.name)"><ArrowLeft />{{ prev.name }}</a>
          <a v-if="next" :href="propertyLink(next.name)">{{ next.name }}<ArrowRight /></a>
        </div>
      </article>
    </div>
  </section>
</template>

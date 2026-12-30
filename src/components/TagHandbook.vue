<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft, ArrowRight, BookOpenText, Check, ChevronDown, ChevronLeft, ChevronRight,
  CodeXml, Copy, Lightbulb, ListFilter, Search, TriangleAlert, X,
} from '@lucide/vue'
import { collections, entryLink, inExample, searchEntries } from '../handbook'
import { course, lessons, link, settings, study } from '../study'
import { cssForHtml } from '../css-tag-help'
import Playground from './Playground.vue'
import './classroom.css'
import './handbook.css'

const props = defineProps<{ selected?: string }>()
const lang = settings.course === 'html' ? 'html' : 'vue3'
const all = collections[lang]
const groups = [...new Set(all.map(e => e.category))]
const query = ref('')
const category = ref('')
const listOpen = ref(false)
const sidebar = ref<HTMLElement>()
const field = ref<HTMLInputElement>()
const snippet = ref<HTMLElement>()
const copied = ref(false)
const current = computed(() => all.find(e => e.id === props.selected) ?? all[0])
const styles = computed(() => lang === 'html' ? cssForHtml(current.value.id) : undefined)
const filtered = computed(() => searchEntries(category.value ? all.filter(e => e.category === category.value) : all, query.value))
const sequence = computed(() => filtered.value.includes(current.value) ? filtered.value : all)
const position = computed(() => sequence.value.indexOf(current.value))
const prev = computed(() => sequence.value[position.value - 1])
const next = computed(() => sequence.value[position.value + 1])
const samples = lessons.value.map(lesson => ({ lesson, items: inExample(lang, lesson.code) }))
const related = computed(() => samples.filter(row => row.items.includes(current.value)).slice(0, 3))
const example = computed(() => ({
  id: 'handbook-' + current.value.id, code: current.value.code,
  html: lang === 'html' ? { selector: 'body' } : undefined,
}))
const last = study.value.last
const back = last && lessons.value.some(l => l.id === last) ? 'lesson/' + last : 'catalog'
function showActive() {
  const list = sidebar.value
  const active = list?.querySelector<HTMLElement>('[aria-current]')
  if (!list || !active) return
  const delta = active.getBoundingClientRect().top - list.getBoundingClientRect().top
  if (delta < 0 || delta + active.offsetHeight > list.clientHeight) {
    list.scrollTop += delta - (list.clientHeight - active.offsetHeight) / 2
  }
}
function goFirst() {
  if (filtered.value.length) {
    listOpen.value = false
    location.hash = entryLink(filtered.value[0])
  }
}
async function toggleList() {
  listOpen.value = !listOpen.value
  if (listOpen.value) {
    await nextTick()
    showActive()
    field.value?.focus({ preventScroll: true })
  }
}
function clear() {
  query.value = ''
  category.value = ''
  field.value?.focus()
}
async function copy() {
  const entry = current.value
  try {
    await navigator.clipboard.writeText(entry.code)
    if (current.value === entry) copied.value = true
  } catch {
    if (snippet.value) window.getSelection()?.selectAllChildren(snippet.value)
  }
}
watch(current, () => {
  listOpen.value = false
  copied.value = false
  nextTick(showActive)
})
watch(filtered, () => { if (sidebar.value) sidebar.value.scrollTop = 0 })
onMounted(showActive)
</script>

<template>
  <section class="handbook" :data-language="lang">
    <div class="guide-top">
      <a :href="link(back)"><ArrowLeft />{{ last ? '返回课堂' : '课程目录' }}</a>
      <span class="guide-divider"></span>
      <h1>标签手册</h1>
      <div class="guide-languages" aria-label="手册语言">
        <a href="#html/tags" :aria-current="lang === 'html' ? 'page' : undefined">HTML <small>{{ collections.html.length }}</small></a>
        <a href="#tags" :aria-current="lang === 'vue3' ? 'page' : undefined">Vue 3 <small>{{ collections.vue3.length }}</small></a>
      </div>
    </div>
    <div class="guide-layout">
      <aside class="panel guide-rail" :class="{ expanded: listOpen }" @keydown.esc="listOpen = false">
        <button class="guide-toggle" :aria-expanded="listOpen" @click="toggleList">
          <Search />{{ query || category || '搜索标签或按分类查找' }}<span>{{ filtered.length }} 项</span>
          <ChevronDown />
        </button>
        <div class="guide-filters">
          <label><Search /><input ref="field" v-model="query" placeholder="标签、属性或用途" aria-label="搜索标签" @keydown.enter="goFirst">
            <button v-if="query" title="清空搜索" @click.prevent="query = ''"><X /></button>
          </label>
          <label><ListFilter />
            <select v-model="category" aria-label="标签分类">
              <option value="">全部分类 · {{ all.length }}</option>
              <option v-for="name in groups" :key="name" :value="name">{{ name }} · {{ all.filter(e => e.category === name).length }}</option>
            </select><ChevronDown />
          </label>
        </div>
        <div ref="sidebar" class="guide-list">
          <p v-if="query" class="guide-count" role="status">找到 {{ filtered.length }} 个条目</p>
          <template v-for="(entry, i) in filtered" :key="entry.id">
            <h3 v-if="!query && filtered[i - 1]?.category !== entry.category">{{ entry.category }}</h3>
            <a :href="entryLink(entry)" :aria-current="entry === current ? 'page' : undefined" @click="listOpen = false">
              <code>{{ entry.label }}</code><span>{{ entry.title }}</span>
            </a>
          </template>
          <div v-if="!filtered.length" class="guide-empty">
            <p>当前范围内没有匹配项。</p><button @click="clear">查看全部</button>
          </div>
        </div>
      </aside>

      <article :key="current.id" class="guide-detail">
        <div class="panel guide-description">
          <div class="guide-meta">
            <span><BookOpenText />{{ course.title }} <ChevronRight /> {{ current.category }}</span>
            <div>
              <a v-if="prev" :href="entryLink(prev)" :aria-label="'上一项 ' + prev.label"><ChevronLeft /></a>
              <span>{{ position + 1 }} / {{ sequence.length }}</span>
              <a v-if="next" :href="entryLink(next)" :aria-label="'下一项 ' + next.label"><ChevronRight /></a>
            </div>
          </div>
          <h2><code>{{ current.label }}</code>{{ current.title }}</h2>
          <p class="guide-purpose">{{ current.purpose }}</p>
          <ul>
            <li v-for="rule in current.rules" :key="rule">{{ rule }}</li>
          </ul>
          <div class="guide-caution"><TriangleAlert /><p><strong>易错点</strong>{{ current.trap }}</p></div>
          <div v-if="styles" class="html-properties">
            <a :href="styles.href">查看 &lt;{{ styles.tag }}&gt; 的 CSS 属性<ChevronRight /></a>
            <p v-if="styles.note">{{ styles.note }}</p>
          </div>
        </div>

        <div class="guide-code-title"><CodeXml /><h3>{{ current.note ? '完整写法' : '动手试试' }}</h3>
          <span v-if="!current.note">可编辑 · 自动保存草稿</span>
        </div>
        <p class="guide-task"><Lightbulb />{{ current.challenge }}</p>
        <template v-if="current.note">
          <div class="guide-static">
            <button @click="copy"><Check v-if="copied" /><Copy v-else />{{ copied ? '已复制' : '复制代码' }}</button>
            <pre><code ref="snippet">{{ current.code }}</code></pre>
          </div>
          <p class="guide-note">{{ current.note }}</p>
        </template>
        <Playground v-else :lesson="example" example />

        <div v-if="related.length" class="guide-related">
          <strong>相关课时</strong>
          <a v-for="{ lesson } in related" :key="lesson.id" :href="link('lesson/' + lesson.id)">
            {{ lesson.title }}<ChevronRight />
          </a>
        </div>
        <div class="guide-turn">
          <a v-if="prev" :href="entryLink(prev)"><ArrowLeft />{{ prev.label }}</a>
          <a v-if="next" :href="entryLink(next)">{{ next.label }}<ArrowRight /></a>
        </div>
      </article>
    </div>
  </section>
</template>

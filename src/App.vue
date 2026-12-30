<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import {
  ArrowRight, BookOpen, Bookmark, Check, ChevronDown, ChevronRight, CircleCheck, Clock3, GraduationCap,
  House, Layers, LayoutGrid, List, Moon, Play, Search, SquareTerminal, Sun, X, CloudDownload,
  AppWindow, Braces, CodeXml, Boxes, Cpu, FileCode2, Feather, Hexagon, Palette, PanelsTopLeft, Zap, BookOpenText,
} from '@lucide/vue'
import { isTauri } from '@tauri-apps/api/core'
import { pad } from './course'
import {
  chapters, completed, course, courseOptions, courseDuration, isDone, lessons, link,
  percent, readRoute, resume, saved, settings, storageError, study,
} from './study'
import ChapterCard from './components/ChapterCard.vue'
import LessonList from './components/LessonList.vue'
import WindowControls from './components/WindowControls.vue'
import UpdatePanel from './components/UpdatePanel.vue'
import { available, currentVersion, installing, scheduleChecks } from './updates'
import { desktop, job } from './toolchains'
import type { Catalog } from './rust-std/catalog'
import './style.css'
import './course-switch.css'
import './window.css'
import './navigation.css'
import './motion.css'
import './handbook-links.css'

const Classroom = defineAsyncComponent(() => import('./components/Classroom.vue'))
const Handbook = defineAsyncComponent(() => import('./components/TagHandbook.vue'))
const PropertyHandbook = defineAsyncComponent(() => import('./components/PropertyHandbook.vue'))
const RustHandbook = defineAsyncComponent(() => import('./components/RustHandbook.vue'))
const ToolchainPanel = defineAsyncComponent(() => import('./components/ToolchainPanel.vue'))
const isRust = computed(() => settings.course === 'rust')
const rustLibrary = shallowRef<Catalog>()
async function indexRust() {
  try { rustLibrary.value = await (await import('./rust-std')).loadCatalog() }
  catch { /* Lesson search stays available. The handbook provides retry. */ }
}
const hasTags = computed(() => settings.course === 'html' || settings.course === 'vue3')
const isCss = computed(() => settings.course === 'css')
const bookTitle = computed(() => isRust.value ? '标准库手册' : isCss.value ? '属性手册' : '标签手册')
const cssLibrary = shallowRef<typeof import('./css-handbook')>()
const library = shallowRef<typeof import('./handbook')>()
const route = ref(readRoute())
const page = computed(() => route.value.split('/')[0] || 'home')
const selected = computed(() => route.value.split('/')[1])
const lesson = computed(() => lessons.value.find(l => l.id === selected.value) ?? resume.value)
const platform = import.meta.env.TAURI_ENV_PLATFORM
const framed = isTauri() && (platform ? platform === 'windows' : navigator.platform === 'Win32')
const viewport = ref<HTMLElement>()
const courseIcons = {
  html: CodeXml, css: Palette, ts: Braces, c: Cpu, cpp: Boxes, qt: PanelsTopLeft,
  rust: Hexagon, tauri: AppWindow, dart: FileCode2, flutter: Feather, vue3: Zap,
}
const navigation = computed(() => [
  { title: '学习首页', page: 'home', icon: House, href: link('home') },
  { title: '课程目录', page: 'catalog', icon: BookOpen, href: link('catalog') },
  { title: '代码练习', page: 'practice', icon: SquareTerminal, href: link('practice/' + (study.value.last || resume.value.id)) },
  { title: '我的收藏', page: 'saved', icon: Bookmark, href: link('saved') },
])
const windowPage = computed(() => page.value === 'lesson' || page.value === 'practice'
  ? lesson.value.title
  : page.value === 'tags' ? bookTitle.value : navigation.value.find(tab => tab.page === page.value)?.title)
const activeTab = computed(() => Math.max(0, navigation.value.findIndex(tab =>
  tab.page === (['lesson', 'tags'].includes(page.value) ? 'catalog' : page.value))))
const expanded = ref<number[]>([Number(selected.value) || resume.value.chapter])
const dialog = ref<HTMLDialogElement>()
type Modal = 'search' | 'stats' | 'courses' | 'updates' | 'tools'
const modal = ref<Modal | null>(null)
const titles = { search: '搜索课程', stats: '学习记录', courses: '切换课程', updates: '软件更新', tools: '本机工具链' }
const searchField = ref<HTMLInputElement>()
const query = ref('')
const rustHits = computed(() => isRust.value && query.value.trim() && rustLibrary.value
  ? rustLibrary.value.search(query.value).slice(0,5) : [])
const cssHits = computed(() => isCss.value && query.value.trim() && cssLibrary.value
  ? cssLibrary.value.lookup(query.value).slice(0,5) : [])
const tagHits = computed(() => hasTags.value && query.value.trim() && library.value
  ? library.value.searchBoth(settings.course, query.value).slice(0, 5) : [])
const matches = computed(() => {
  const term = query.value.trim().toLowerCase()
  return lessons.value.filter(l => [l.title, l.explanation, l.html?.detail, l.css?.detail, l.script?.detail, l.rust?.detail, l.rust?.explore, l.rust && l.code,
    l.script?.explore, l.script && (l.script.lang === 'ts' ? 'TypeScript' : 'JavaScript'),
    l.tauri?.detail, l.tauri?.pitfall, l.tauri?.explore, l.tauri?.outcome, l.tauri?.file, l.tauri && l.code,
    l.mobile?.detail, l.mobile?.pitfall, l.mobile?.explore, l.mobile?.outcome, l.mobile?.file, l.mobile && l.code,
    l.qt?.detail, l.qt?.pitfall, l.qt?.explore, l.qt?.outcome, l.qt?.file, l.qt && l.code,
    l.native?.detail, l.native?.pitfall, l.native?.explore, l.native && l.code,
    l.task, chapters.value[l.chapter - 1].title, l.id.replace('-', '.')]
    .join(' ').toLowerCase().includes(term))
})
const chapterCount = (n: number) => chapters.value[n - 1].lessons.filter(isDone).length

async function openModal(type: Modal) {
  modal.value = type
  query.value = ''
  if (type === 'search' && isRust.value && !rustLibrary.value) void indexRust()
  if (type === 'search' && isCss.value && !cssLibrary.value) {
    void import('./css-handbook').then(module => cssLibrary.value = module)
  }
  if (type === 'search' && hasTags.value && !library.value) {
    void import('./handbook').then(module => library.value = module)
  }
  await nextTick()
  dialog.value?.showModal()
  if (type === 'search') searchField.value?.focus()
  if (type === 'courses') dialog.value?.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true })
}
async function searchFirst() {
  if (isRust.value && !rustLibrary.value) await indexRust()
  if (rustHits.value.length) {
    dialog.value?.close()
    location.hash = rustHits.value[0].href
    return
  }
  if (isCss.value && !cssLibrary.value) cssLibrary.value = await import('./css-handbook')
  if (cssHits.value.length && cssLibrary.value) {
    dialog.value?.close()
    location.hash = cssLibrary.value.propertyLink(cssHits.value[0].name)
    return
  }
  if (hasTags.value && !library.value) library.value = await import('./handbook')
  if (tagHits.value.length && library.value) {
    dialog.value?.close()
    location.hash = library.value.entryLink(tagHits.value[0])
    return
  }
  if (!matches.value.length) return
  dialog.value?.close()
  location.hash = link('lesson/' + matches.value[0].id)
}
function onKey(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openModal('search')
  }
}
function toggleChapter(n: number) {
  if (expanded.value.includes(n)) expanded.value = expanded.value.filter(i => i !== n)
  else expanded.value.push(n)
}
async function navigate() {
  dialog.value?.close()
  route.value = readRoute()
  if (page.value === 'catalog') expanded.value = [Number(selected.value) || resume.value.chapter]
  await nextTick()
  if (framed) viewport.value?.scrollTo(0, 0)
  else window.scrollTo(0, 0)
  const current = document.querySelector<HTMLElement>('.course-switch [aria-current]')
  if (current?.offsetWidth) current.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  if (page.value === 'catalog' && selected.value) {
    document.getElementById('chapter-' + selected.value)?.scrollIntoView({ block: 'nearest' })
  }
}
let stopChecks: (() => void) | undefined
onMounted(() => {
  stopChecks = scheduleChecks()
  window.addEventListener('hashchange', navigate)
  window.addEventListener('keydown', onKey)
  navigate()
})
onUnmounted(() => {
  stopChecks?.()
  window.removeEventListener('hashchange', navigate)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <header class="topbar" :class="{ 'window-frame': framed }">
    <div class="wrap bar-content" :data-tauri-drag-region="framed ? 'true' : undefined">
      <a :href="link('home')" class="brand" aria-label="Momacode 首页">
        <svg width="39" height="36" viewBox="0 0 42 36" aria-hidden="true">
          <path fill="#0bba94" d="M1 29V7a4 4 0 0 1 7-2.6L21 19 34 4.4a4 4 0 0 1 7 2.6v22a4 4 0 0 1-8 0V17L24 27a4 4 0 0 1-6 0L9 17v12a4 4 0 0 1-8 0"/>
          <path fill="#176f70" d="M18 27 9 17 2 4.5Q5 1 8 4.4L21 19l-1 8.9Z"/>
          <path fill="#23395a" d="M18 27 34 4.4Q37 1 40 4.5L33 17l-9 10a4 4 0 0 1-6 0"/>
        </svg>
        <span>Momacode</span>
      </a>
      <div v-if="framed" class="window-trail" data-tauri-drag-region="deep">
        <span>{{ course.title }}</span>
        <ChevronRight aria-hidden="true" />
        <span>{{ windowPage }}</span>
      </div>
      <div class="navigation-strip">
        <div class="course-switch" role="group" aria-label="切换课程">
          <a v-for="item in courseOptions" :key="item.id" :href="item.href"
            :aria-current="settings.course === item.id ? 'page' : undefined">{{ item.title }}</a>
        </div>
        <button class="course-picker" aria-haspopup="dialog" :aria-expanded="modal === 'courses'"
          :aria-label="'切换课程，当前为 ' + course.title" @click="openModal('courses')">
          {{ course.title }}<ChevronDown />
        </button>
        <nav aria-label="主导航" :style="{ '--tab': activeTab }">
          <a v-for="(tab, index) in navigation" :key="tab.page" :href="tab.href"
            :class="{ active: activeTab === index }" :aria-current="activeTab === index ? 'page' : undefined">
            <component :is="tab.icon" />{{ tab.title }}
          </a>
        </nav>
      </div>
      <div class="bar-tools">
        <button class="search-trigger" title="搜索课程 (Ctrl + K)" aria-label="搜索课程" @click="openModal('search')">
          <Search /><span>搜索课程</span><kbd>Ctrl K</kbd>
        </button>
        <button class="icon-button theme" @click="settings.dark = !settings.dark"
          :title="settings.dark ? '切换到浅色模式' : '切换到深色模式'">
          <Sun v-if="settings.dark" /><Moon v-else />
        </button>
        <button v-if="framed" class="icon-button update-shortcut" :class="{ notified: available }"
          title="软件更新" aria-label="软件更新" @click="openModal('updates')"><CloudDownload /></button>
        <button class="profile" :class="{ notified: available }" title="我的学习记录与软件更新" @click="openModal('stats')">
          <img src="/momacode.png" alt="我的学习记录">
        </button>
      </div>
      <WindowControls v-if="framed" />
    </div>
  </header>

  <div ref="viewport" class="page-viewport">
    <p v-if="storageError" class="warning" role="alert">本机存储空间不足或不可用，请及时复制保存练习代码。</p>
    <main class="wrap" :class="settings.course + '-course'">
      <section v-if="page === 'home'" :key="settings.course" class="home">
        <div class="hero">
          <div class="hero-content">
            <div class="course-label"><GraduationCap />{{ settings.course === 'dart' ? '编程语言' : ['qt', 'tauri', 'flutter'].includes(settings.course) ? '跨平台开发' : ['rust','c','cpp'].includes(settings.course) ? '系统编程' : '前端开发' }}<span>交互式课程</span></div>
            <h1><em>{{ course.title }}</em> 从入门到实战</h1>
            <p>{{ course.intro }}</p>
            <div class="hero-actions">
              <a class="primary start" :href="link('lesson/' + resume.id)">
                <Play fill="currentColor" />{{ percent === 100 ? '重新复习' : study.last ? '继续学习' : '开始学习' }}
              </a>
              <div class="overall">
                <div><span>学习进度</span><strong>{{ completed.length }} / {{ lessons.length }} 课时</strong></div>
                <progress :value="completed.length" :max="lessons.length" aria-label="学习进度" :title="percent + '%'"></progress>
              </div>
            </div>
          </div>
        </div>
        <div class="section-title">
          <h2>课程章节</h2>
          <span class="course-meta">{{ chapters.length }} 章<span>·</span>{{ lessons.length }} 课时<span class="total-time"><Clock3 />{{ Math.floor(courseDuration / 60) }} 小时 {{ courseDuration % 60 }} 分钟</span></span>
          <a v-if="hasTags || isCss || isRust" class="tag-launch" :href="link('tags')"><BookOpenText />{{ bookTitle }}</a>
          <div class="view-buttons">
            <button title="网格视图" :aria-pressed="!settings.list" @click="settings.list = false"><LayoutGrid /></button>
            <button title="列表视图" :aria-pressed="settings.list" @click="settings.list = true"><List /></button>
          </div>
        </div>
        <div :key="settings.list ? 'list' : 'grid'" class="chapters" :class="{ 'as-list': settings.list }">
          <ChapterCard v-for="chapter in chapters" :key="chapter.number" :item="chapter" />
        </div>
      </section>

      <section v-else-if="page === 'catalog'" class="subpage">
        <div class="page-heading">
          <div><h1>课程目录</h1><p>{{ course.title }} 从入门到实战 · 已完成 {{ completed.length }} / {{ lessons.length }} 课时</p></div>
          <button class="secondary" @click="expanded = expanded.length === chapters.length ? [] : chapters.map(c => c.number)">
            {{ expanded.length === chapters.length ? '全部收起' : '全部展开' }}<ChevronDown :class="{ turn: expanded.length === chapters.length }" />
          </button>
        </div>
        <a v-if="hasTags || isCss || isRust" class="tag-catalog panel" :href="link('tags')">
          <BookOpenText /><strong>{{ course.title }} {{ bookTitle }}</strong>
          <span>{{ isRust ? '查 std、core、alloc 的 API、使用示例与版本变化' : isCss ? '按属性或标签查用法、看生效条件、动手改样式' : '查用法、看示例、动手改代码' }}</span><ChevronRight />
        </a>
        <section v-for="c in chapters" :id="'chapter-' + c.number" :key="c.number" class="chapter-panel panel" :class="'tone-' + c.number">
          <button class="accordion" :aria-expanded="expanded.includes(c.number)" @click="toggleChapter(c.number)">
            <span class="art"></span>
            <span class="chapter-name"><small>第 {{ pad(c.number) }} 章</small>{{ c.title }}</span>
            <span class="chapter-count">{{ chapterCount(c.number) }} / {{ c.lessons.length }} 课时</span>
            <ChevronDown :class="{ turn: expanded.includes(c.number) }" />
          </button>
          <Transition name="unfold">
            <div v-if="expanded.includes(c.number)" class="chapter-lessons"><LessonList :items="c.lessons" /></div>
          </Transition>
        </section>
      </section>

      <section v-else-if="page === 'saved'" class="subpage">
        <div class="page-heading">
          <div><h1>我的收藏</h1><p>共收藏 {{ saved.length }} 个课时</p></div>
          <a class="secondary" :href="link('catalog')">课程目录<ArrowRight /></a>
        </div>
        <div class="panel">
          <LessonList v-if="saved.length" :items="saved" />
          <div v-else class="empty">
            <Bookmark /><h2>还没有收藏的课时</h2>
            <p>点击课时旁的书签，就能在这里找到它。</p>
            <a class="primary" :href="link('catalog')">浏览课程<ArrowRight /></a>
          </div>
        </div>
      </section>

      <Handbook v-else-if="page === 'tags' && hasTags" :key="settings.course" :selected="selected" />
      <PropertyHandbook v-else-if="page === 'tags' && isCss" :selected="selected" />
      <RustHandbook v-else-if="page === 'tags' && isRust" :selected="selected" @tools="openModal('tools')" />
      <Suspense v-else>
        <Classroom :key="settings.course + lesson.id + page" :lesson="lesson" :practice="page === 'practice'" />
        <template #fallback><div class="empty">正在准备编辑器…</div></template>
      </Suspense>
    </main>
  </div>

  <dialog ref="dialog" class="overlay" :class="{ 'course-sheet': modal === 'courses' }"
    @close="modal = null" @click.self="dialog?.close()" :aria-label="modal ? titles[modal] : undefined">
    <div v-if="modal === 'courses'" class="course-menu">
      <div class="find">
        <h2>切换课程</h2>
        <button class="icon-button" title="关闭" @click="dialog?.close()"><X /></button>
      </div>
      <div class="course-options">
        <a v-for="item in courseOptions" :key="item.id" :href="item.href" :data-course="item.id"
          :aria-current="settings.course === item.id ? 'page' : undefined" @click="dialog?.close()">
          <component :is="courseIcons[item.id]" aria-hidden="true" />
          <span>{{ item.title }}<small>{{ item.done }} / {{ item.total }} 课时</small></span>
          <Check v-if="settings.course === item.id" aria-label="当前课程" />
        </a>
      </div>
    </div>
    <div v-else-if="modal === 'search'">
      <div class="find">
        <Search /><input ref="searchField" v-model="query" type="search" :placeholder="'搜索 ' + course.title + ' 课时或知识点'" @keydown.enter="searchFirst">
        <button class="icon-button" title="关闭" @click="dialog?.close()"><X /></button>
      </div>
      <div class="results">
        <div v-if="rustHits.length" class="tag-hits">
          <a v-for="item in rustHits" :key="item.id" :href="item.href" @click="dialog?.close()">
            <code>{{ item.path }}{{ item.implQuery ? '::'+item.implQuery : '' }}</code><small>{{ item.implQuery ? '相关实现' : item.extra?.removed ? '已移除' : item.unstable ? '实验' : item.since || 'Rust' }}</small>
          </a>
        </div>
        <div v-if="cssHits.length && cssLibrary" class="tag-hits">
          <a v-for="item in cssHits" :key="item.name" :href="cssLibrary.propertyLink(item.name)" @click="dialog?.close()">
            <code>{{ item.name }}</code><span>{{ item.title }}</span><small>CSS</small>
          </a>
        </div>
        <div v-if="tagHits.length && library" class="tag-hits">
          <a v-for="entry in tagHits" :key="entry.id" :href="library.entryLink(entry)" @click="dialog?.close()">
            <code>{{ entry.label }}</code><span>{{ entry.title }}</span>
            <small>{{ entry.lang === 'html' ? 'HTML' : 'Vue 3' }}</small>
          </a>
        </div>
        <LessonList v-if="matches.length" :items="matches" @select="dialog?.close()" />
        <p v-else-if="!tagHits.length && !cssHits.length && !rustHits.length" class="empty">没有匹配的内容，换个关键词试试。</p>
      </div>
    </div>
    <UpdatePanel v-else-if="modal === 'updates'" @dismiss="dialog?.close()" @tools="modal = 'tools'" />
    <ToolchainPanel v-else-if="modal === 'tools' && desktop" @dismiss="dialog?.close()" />
    <div v-else-if="modal === 'stats'" class="stats">
      <div class="stats-top">
        <img src="/momacode.png" alt=""><h2>{{ course.title }} 学习记录</h2>
        <button class="icon-button" title="关闭" @click="dialog?.close()"><X /></button>
      </div>
      <button class="version-link" @click="modal = 'updates'">
        <CloudDownload /> 软件更新
        <span>{{ installing ? '正在更新' : available ? '发现新版本' : 'v' + currentVersion }}</span>
        <ChevronRight />
      </button>
      <button v-if="desktop" class="version-link" @click="modal = 'tools'">
        <SquareTerminal /> 本机工具链<span>{{ job.busy ? '任务进行中' : '检测与更新' }}</span><ChevronRight />
      </button>
      <div class="stats-line">
        <span><CircleCheck />已完成 {{ completed.length }} 节</span>
        <span><Bookmark />收藏 {{ saved.length }} 节</span>
        <span><Layers />进度 {{ percent }}%</span>
      </div>
      <a v-for="c in chapters" :key="c.number" :href="link('catalog/' + c.number)" @click="dialog?.close()">
        {{ c.title }} <progress :value="chapterCount(c.number)" :max="c.lessons.length"></progress>
        {{ chapterCount(c.number) }}/{{ c.lessons.length }}
        <Check v-if="chapterCount(c.number) === c.lessons.length" /><ArrowRight v-else />
      </a>
      <p><Clock3 />学习记录和代码草稿自动保存在这台设备上。</p>
    </div>
  </dialog>
</template>

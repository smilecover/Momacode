import { computed, reactive, ref, watch } from 'vue'
import { chapters as vueChapters, type Lesson } from './course'
import { htmlChapters } from './html-course'
import { cssChapters } from './css-course'
import { rustChapters } from './rust-course'
import { tsChapters } from './ts-course'
import { tauriChapters } from './tauri-course'
import { qtChapters } from './qt-course'
import { dartChapters } from './mobile-course/dart'
import { flutterChapters } from './mobile-course/flutter'
import { cChapters, cppChapters } from './native-course'

type CourseId = keyof typeof courses
export const courses = {
  html: {
    title: 'HTML', chapters: htmlChapters, file: 'index.html',
    intro: '和小墨一起，亲手写出第一张活动报名页。',
    challenge: '要不要给读书会增加一个下午场，并让访客选择参加的场次？',
  },
  css: {
    title: 'CSS', chapters: cssChapters, file: 'style.css',
    intro: '和小墨一起，为海风读书会设计响应式页面。',
    challenge: '试试给读书会换一套晚霞配色，再切到窄屏看看效果。',
  },
  ts: {
    title: 'TS / JS', chapters: tsChapters, file: 'main.ts',
    intro: '从 JavaScript 运行机制到 TypeScript 类型设计。',
    challenge: '试着加一个候补队列，取消报名时按先后顺序补位。',
  },
  c: {
    title: 'C', chapters: cChapters, file: 'main.c',
    intro: '从第一行输出，到用指针和内存构建成绩统计工具。',
    challenge: '为成绩统计工具增加按分数区间分组的直方图。',
  },
  cpp: {
    title: 'C++', chapters: cppChapters, file: 'main.cpp',
    intro: '用现代 C++ 管理资源、组织数据，开发任务调度器。',
    challenge: '试着为任务调度器加入截止时间，给同分任务设计新的排序规则。',
  },
  qt: {
    title: 'Qt', chapters: qtChapters, file: 'main.cpp',
    intro: '用 C++、Widgets 和 QML，打造跨平台学习清单。',
    challenge: '试着给学习清单加一个「只看未完成」筛选，并验证重启后筛选状态仍能保留。',
  },
  rust: {
    title: 'Rust', chapters: rustChapters, file: 'main.rs',
    intro: '从理解所有权到独立开发命令行工具。',
    challenge: '试试为读书会工具加入候补名单，再为补位规则编写回归测试。',
  },
  tauri: {
    title: 'Tauri', chapters: tauriChapters, file: 'src-tauri/src/lib.rs',
    intro: '用 Vue 与 Rust 开发跨平台记忆卡片应用。',
    challenge: '试着为记忆卡片加入复习间隔，模拟两扇窗口同时提交，验证存档始终一致。',
  },
  dart: {
    title: 'Dart', chapters: dartChapters, file: 'bin/main.dart',
    intro: '从空安全到异步并发，写出阅读进度工具。',
    challenge: '把最后一节输出的 JSON 交给 Flutter 书房，验证页码和总进度。',
  },
  flutter: {
    title: 'Flutter', chapters: flutterChapters, file: 'lib/main.dart',
    intro: '用 Dart 开发能保存阅读进度的小墨书房。',
    challenge: '为小墨书房增加搜索和排序，验证筛选后翻页依然更新正确的书。',
  },
  vue3: {
    title: 'Vue 3', chapters: vueChapters, file: 'App.vue',
    intro: '和小墨一起，构建你的第一个 Vue 应用。',
    challenge: '要不要给任务清单加个「清除已完成」按钮？',
  },
}

export const storageError = ref(false)
function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) ?? fallback : fallback
  } catch { return fallback }
}
function store(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) }
  catch { storageError.value = true }
}
function progress(id: CourseId) {
  const key = 'momacode:' + id + ':v1'
  const initial = { completed: [] as string[], saved: [] as string[], drafts: {} as Record<string, string>, last: '' }
  const record = reactive({ ...initial, ...load(key, initial) })
  watch(record, () => store(key, record))
  return record
}
const records = Object.fromEntries((Object.keys(courses) as CourseId[]).map(id => [id, progress(id)]))
export const courseOptions = computed(() => (Object.keys(courses) as CourseId[]).map(id => {
  const { title, chapters } = courses[id]
  const items = chapters.flatMap(chapter => chapter.lessons)
  const done = items.filter(item => records[id].completed.includes(item.id)).length
  return { id, title, href: id === 'vue3' ? '#home' : '#' + id + '/home', done, total: items.length }
}))
const previous = load('momacode:vue3:v1', { dark: false, list: false })
const prefsKey = 'momacode:preferences'
const prefs = { dark: !!previous.dark, list: !!previous.list, course: 'html' as CourseId }
export const settings = reactive({ ...prefs, ...load(prefsKey, prefs) })
watch(settings, () => store(prefsKey, settings))
watch(() => settings.dark, dark => document.documentElement.classList.toggle('dark', dark), { immediate: true })

// Old Vue links keep their unprefixed routes and their original storage key.
export function readRoute() {
  const path = location.hash.slice(1)
  const prefix = path.split('/')[0]
  if (path) settings.course = Object.prototype.hasOwnProperty.call(courses, prefix) ? prefix as CourseId : 'vue3'
  return (settings.course === 'vue3' ? path : path.slice(prefix.length + 1)) || 'home'
}
export const course = computed(() => courses[settings.course])
export const chapters = computed(() => course.value.chapters)
export const lessons = computed(() => chapters.value.flatMap(c => c.lessons))
export const study = computed(() => records[settings.course])
export const link = (path: string) => (settings.course === 'vue3' ? '#' : '#' + settings.course + '/') + path
export const isDone = (item: Lesson) => study.value.completed.includes(item.id)
export const isSaved = (item: Lesson) => study.value.saved.includes(item.id)
export const completed = computed(() => lessons.value.filter(isDone))
export const percent = computed(() => Math.round(100 * completed.value.length / lessons.value.length))
export const saved = computed(() => lessons.value.filter(isSaved))
export const resume = computed(() => {
  const last = lessons.value.find(l => l.id === study.value.last)
  return last && !isDone(last) ? last : lessons.value.find(l => !isDone(l)) ?? lessons.value[0]
})
export const courseDuration = computed(() => chapters.value.reduce((total, c) => total + c.minutes, 0))
export function toggleSaved(item: Lesson) {
  if (isSaved(item)) study.value.saved = study.value.saved.filter(id => id !== item.id)
  else study.value.saved.push(item.id)
}
export function markDone(item: Lesson) {
  if (!isDone(item)) study.value.completed.push(item.id)
}

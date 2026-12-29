import { computed, reactive, ref, watch } from 'vue'
import { chapters as vueChapters, type Lesson } from './course'
import { htmlChapters } from './html-course'
import { cssChapters } from './css-course'
import { rustChapters } from './rust-course'
import { tsChapters } from './ts-course'

type CourseId = keyof typeof courses
const courses = {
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
  rust: {
    title: 'Rust', chapters: rustChapters, file: 'main.rs',
    intro: '从理解所有权到独立开发命令行工具。',
    challenge: '试试为读书会工具加入候补名单，再为补位规则编写回归测试。',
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
const records = { html: progress('html'), css: progress('css'), ts: progress('ts'), rust: progress('rust'), vue3: progress('vue3') }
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

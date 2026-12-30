<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { Check, ChevronRight, Copy, Monitor, Play, RotateCcw, Smartphone, X } from '@lucide/vue'
import { basicSetup } from 'codemirror'
import { EditorView } from '@codemirror/view'
import { oneDark } from '@codemirror/theme-one-dark'
import { vue } from '@codemirror/lang-vue'
import { cpp } from '@codemirror/lang-cpp'
import { rust } from '@codemirror/lang-rust'
import { isTauri } from '@tauri-apps/api/core'
import { projectEditor } from '../project-editor'
import ProjectOutput from './ProjectOutput.vue'
import NativeOutput from './NativeOutput.vue'
import { javascript } from '@codemirror/lang-javascript'
import ScriptOutput from './ScriptOutput.vue'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { renderCss } from '../css-preview'
import { renderHtml } from '../html-preview'
import { course, settings, study, storageError } from '../study'
import type { Lesson } from '../course'

type Exercise = Pick<Lesson, 'id' | 'code' | 'rust' | 'native' | 'script' | 'qt' | 'tauri' | 'mobile'> & {
  css?: Pick<NonNullable<Lesson['css']>, 'markup' | 'checks'>
  html?: Pick<NonNullable<Lesson['html']>, 'selector' | 'text'>
}
const { lesson, example } = defineProps<{ lesson: Exercise, example?: boolean }>()
const emit = defineEmits<{ check: [matched: boolean] }>()
const matches = ref(false)
const nativeTask = lesson.rust ?? lesson.native
const project = lesson.qt ?? lesson.tauri ?? lesson.mobile
const guide = lesson.html ?? lesson.css ?? lesson.script ?? nativeTask ?? project
const nativeOutput = ref<InstanceType<typeof NativeOutput>>()
const desktop = isTauri() && !['android', 'ios'].includes(import.meta.env.TAURI_ENV_PLATFORM)
const nativeSource = ref('')
const scriptOutput = ref<InstanceType<typeof ScriptOutput>>()
const inspection = ref<HTMLDialogElement>()
const structure = ref<HTMLDialogElement>()
const narrow = ref(false)
// Check responsive exercises at both widths even on a small desktop window.
const widths = [...new Set(lesson.css?.checks.flatMap(([, , , width]) => width ? [width] : []))]
const probes = ref<HTMLIFrameElement[]>([])
const reports = new Map<number, string[]>()
const values = ref<string[]>([])
const documentTitle = ref('')
const file = project?.file ?? (lesson.script ? 'main.' + lesson.script.lang : course.value.file)
const record = study.value
const container = ref<HTMLElement>()
const preview = ref<HTMLIFrameElement>()
const confirm = ref<HTMLDialogElement>()
const result = ref('')
const error = ref('')
const runtimeError = ref(false)
const copied = ref(false)
const running = ref(true)
const revision = ref(0)
const storeKey = 'momacode:exercise:' + lesson.id
let editor: EditorView
let timer: number
let copyTimer: number
let saved = '[]'
if (!guide) {
  try { saved = localStorage.getItem(storeKey) ?? '[]' } catch { storageError.value = true }
}

let request = 0
async function run() {
  if (project) {
    nativeSource.value = editor.state.doc.toString()
    return
  }
  if (nativeTask) return nativeOutput.value?.request(false)
  const current = ++request
  clearTimeout(timer)
  running.value = true
  error.value = ''
  runtimeError.value = false
  try {
    const source = editor.state.doc.toString()
    if (lesson.script) {
      scriptOutput.value?.run(source)
      return
    } else if (lesson.css) {
      reports.clear()
      result.value = renderCss(source, lesson.css, settings.dark)
    } else if (lesson.html) {
      result.value = renderHtml(source, lesson.html, settings.dark)
    } else {
      const { renderPreview } = await import('../preview')
      if (current !== request) return
      result.value = renderPreview(source, saved, settings.dark)
    }
    revision.value++
  } catch (e) {
    result.value = ''
    error.value = e instanceof Error ? e.message : String(e)
  }
  if (error.value) running.value = false
}
watch(() => settings.dark, dark => {
  for (const frame of [preview.value, ...probes.value]) {
    frame?.contentWindow?.postMessage({ type: 'theme', dark }, '*')
  }
})
function onPreviewMessage(event: MessageEvent) {
  if (lesson.css) {
    if (event.data?.type !== 'css-check') return
    const frames = widths.length ? probes.value : [preview.value]
    const frame = frames.find(frame => frame?.contentWindow === event.source)
    if (!frame) return
    const width = Number.parseInt(frame.style.width) || 0
    if (width && event.data.width !== width) return
    reports.set(width, event.data.values)
    if (reports.size < (widths.length || 1)) return
    const checks = lesson.css.checks
    values.value = checks.map(([, , , viewport], i) => reports.get(viewport ?? widths[0] ?? 0)![i])
    matches.value = checks.every(([, , expected], i) => values.value[i] === expected)
    running.value = false
    emit('check', matches.value)
    return
  }
  if (event.source !== preview.value?.contentWindow) return
  if (lesson.html) {
    if (event.data?.type !== 'html-check') return
    matches.value = event.data.matches === true
    documentTitle.value = event.data.title
    running.value = false
    emit('check', matches.value)
    return
  }
  if (event.data?.type === 'vue-error' || event.data?.type === 'vue-ready') {
    if (event.data.type === 'vue-error') runtimeError.value = true
    running.value = false
    return
  }
  if (event.data?.type !== 'exercise-storage') return
  const data = event.data.data
  if (typeof data !== 'string' || data.length > 64000) return
  try {
    const entries = JSON.parse(data)
    if (!Array.isArray(entries) || !entries.every(p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'string'))) return
    saved = data
    localStorage.setItem(storeKey, data)
  } catch { storageError.value = true }
}
function locate(line: number, column: number) {
  const row = editor.state.doc.line(Math.min(line, editor.state.doc.lines))
  editor.dispatch({ selection: { anchor: Math.min(row.to, row.from + column - 1) }, scrollIntoView: true })
  editor.focus()
}
function replaceDeclaration(before: string, after: string) {
  if (!lesson.css || !example) return
  const source = editor.state.doc.toString()
  const from = source.indexOf(before)
  if (from < 0 || from !== source.lastIndexOf(before)) return
  editor.dispatch({ changes: { from, to: from + before.length, insert: after } })
  run()
}
defineExpose({ replaceDeclaration })
function reset() {
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: lesson.code } })
  confirm.value?.close()
  if (!nativeTask) run()
}
async function copyCode() {
  try {
    await navigator.clipboard.writeText(editor.state.doc.toString())
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => copied.value = false, 1800)
  } catch {
    editor.dispatch({ selection: { anchor: 0, head: editor.state.doc.length } })
    editor.focus()
    window.alert('已选中代码，请按 Ctrl+C 复制。')
  }
}
onMounted(() => {
  window.addEventListener('message', onPreviewMessage)
  editor = new EditorView({
    parent: container.value,
    doc: record.drafts[lesson.id] ?? lesson.code,
    extensions: [
      basicSetup, oneDark, EditorView.lineWrapping,
      project ? projectEditor(project) :
      lesson.native ? cpp() : lesson.rust ? rust() : lesson.script ? javascript({ typescript: lesson.script.lang === 'ts' }) : lesson.css ? css() : lesson.html ? html() : vue(),
      EditorView.contentAttributes.of({ 'aria-label': file + ' 代码编辑器' }),
      EditorView.updateListener.of(update => {
        if (!update.docChanged) return
        const source = update.state.doc.toString()
        if (source === lesson.code) delete record.drafts[lesson.id]
        else record.drafts[lesson.id] = source
        if (nativeTask || project) {
          nativeSource.value = source
          return
        }
        clearTimeout(timer)
        running.value = true
        timer = window.setTimeout(run, 500)
      }),
    ],
  })
  if (nativeTask) nativeSource.value = editor.state.doc.toString()
  else run()
})
onUnmounted(() => {
  request++
  clearTimeout(timer)
  clearTimeout(copyTimer)
  window.removeEventListener('message', onPreviewMessage)
  editor.destroy()
})
</script>

<template>
  <div class="playground" @keydown.ctrl.enter.prevent="run" @keydown.meta.enter.prevent="run">
    <section class="code-area">
      <div class="tool-row">
        <span class="file">
          <b v-if="lesson.native || project" class="lang-badge">{{ course.title }}</b>
          <b v-else-if="lesson.rust" class="rs">RS</b>
          <b v-else-if="lesson.script" :class="lesson.script.lang">{{ lesson.script.lang.toUpperCase() }}</b>
          <svg v-else-if="lesson.css" viewBox="0 0 32 34"><path fill="#438bff" d="M1 0h30l-3 30-12 4-12-4Z"/><path fill="white" d="M7 6h18l-2 18-7 2-7-2-.5-5h4l.2 2 3.3 1 3.4-1 .4-4H11v-4h9l.3-3H7Z"/></svg>
          <svg v-else-if="lesson.html" viewBox="0 0 32 34"><path fill="#f06532" d="M1 0h30l-3 30-12 4-12-4Z"/><path fill="white" d="M7 6h18v4H12l.4 3H24l-1 11-7 2-7-2-.5-6h4l.2 3 3.3 1 3.4-1 .4-4H8Z"/></svg>
          <svg v-else viewBox="0 0 32 28"><path fill="#42b883" d="M0 0h7l9 15L25 0h7L16 28Z"/><path fill="#a8bdde" d="M7 0h6l3 5 3-5h6l-9 16Z"/></svg>
          <span v-if="project" :title="file">{{ file.split('/').pop() }}</span><template v-else>{{ file }}</template>
        </span>
        <button v-if="lesson.css" class="markup-toggle" @click="structure?.showModal()">查看 HTML</button>
        <button title="重置代码" @click="confirm?.showModal()"><RotateCcw /></button>
        <button :title="copied ? '已复制' : '复制代码'" @click="copyCode"><Check v-if="copied" /><Copy v-else /></button>
        <button v-if="nativeTask && desktop" class="markup-toggle" @click="nativeOutput?.request(true)">本机测试</button>
        <button v-if="project" class="primary" title="定位到练习行" @click="locate(project.line, 1)">定位练习</button>
        <button v-else class="primary" :title="nativeTask && !desktop ? '检查语法 (Ctrl + Enter)' : '运行 (Ctrl + Enter)'" @click="run">
          <Play fill="currentColor" />{{ nativeTask ? (desktop ? '本机运行' : '检查语法') : '运行' }}
        </button>
      </div>
      <div ref="container" class="editor"></div>
    </section>
    <ProjectOutput v-if="project" :task="project" :kind="lesson.mobile?.kind ?? (lesson.tauri ? 'tauri' : 'qt')" :id="lesson.id" @locate="locate($event, 1)" :source="nativeSource" @check="emit('check', $event)" />
    <NativeOutput v-else-if="nativeTask" ref="nativeOutput" :task="nativeTask" :source="nativeSource" :desktop="desktop"
      @locate="locate" @check="emit('check', $event)" />
    <ScriptOutput v-else-if="lesson.script" ref="scriptOutput" :task="lesson.script" @locate="locate" @check="emit('check', $event)" />
    <section v-else class="output" :class="{ narrow }">
      <div class="tool-row">
        <Monitor />实时预览
        <button v-if="lesson.css" class="narrow-toggle" title="切换窄屏预览" :aria-pressed="narrow" @click="narrow = !narrow">
          <Smartphone />窄屏
        </button>
        <span v-if="documentTitle" class="tab-title" :title="documentTitle">{{ documentTitle }}</span>
        <button v-if="lesson.css && !example && !error" class="run-status inspect" :class="{ pending: !matches }" :disabled="running"
          title="对照浏览器计算值和练习目标" aria-live="polite" @click="inspection?.showModal()">
          {{ running ? '正在更新' : matches ? '样式已匹配' : '等待练习' }}<ChevronRight />
        </button>
        <span v-else class="run-status" :class="{ error: error || runtimeError, pending: !example && guide && !matches }" aria-live="polite">
          {{ error ? '编译失败' : running ? '正在更新' : runtimeError ? '运行出错' : example || !guide ? '自动运行' : matches ? '结构已匹配' : '等待练习' }}
        </span>
      </div>
      <pre v-if="error" class="compile-error" role="alert">{{ error }}</pre>
      <iframe v-else-if="result" :key="revision" ref="preview" :title="course.title + ' 运行结果'"
        sandbox="allow-scripts allow-forms" :srcdoc="result"></iframe>
      <template v-if="result && widths.length">
        <iframe v-for="width in widths" :key="revision + '-' + width" ref="probes" class="probe" inert aria-hidden="true"
          tabindex="-1" sandbox="allow-scripts" :style="{ width: width + 'px' }" :srcdoc="result"></iframe>
      </template>
    </section>
  </div>
  <div v-if="example && lesson.css && !running && values[0]" class="property-result">
    <span>首个匹配项的计算值</span>
    <code>{{ lesson.css.checks[0][0] }} { {{ lesson.css.checks[0][1] }}: {{ values[0] }}; }</code>
  </div>
  <dialog v-if="lesson.css" ref="structure" class="overlay solution" aria-label="HTML 结构" @click.self="structure?.close()">
    <div>
      <div class="find"><h2>HTML 结构</h2><button title="关闭" class="icon-button" @click="structure?.close()"><X /></button></div>
      <p>本节已准备好这些元素。回到 style.css，使用选择器为它们添加样式。</p>
      <pre><code>{{ lesson.css.markup }}</code></pre>
    </div>
  </dialog>
  <dialog v-if="lesson.css" ref="inspection" class="overlay inspection" aria-label="样式检查" @click.self="inspection?.close()">
    <div>
      <div class="find"><h2>样式检查</h2><button title="关闭" class="icon-button" @click="inspection?.close()"><X /></button></div>
      <p>对照浏览器计算出的样式，找出还需调整的属性。颜色可能显示为 RGB 值，尺寸可能换算成像素。</p>
      <table>
        <thead><tr><th>元素与属性</th><th>当前值</th><th>目标值</th></tr></thead>
        <tbody>
          <tr v-for="([selector, property, expected, viewport], i) in lesson.css.checks" :key="i">
            <th scope="row"><span>{{ selector }} {{ viewport ? '· ' + viewport + 'px' : '' }}</span>{{ property }}</th>
            <td :class="values[i] === expected ? 'correct' : 'different'">
              <Check v-if="values[i] === expected" aria-label="已匹配" /><X v-else aria-label="待调整" />{{ values[i] || '未设置' }}
            </td>
            <td>{{ expected }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </dialog>
  <dialog ref="confirm" class="overlay reset-box">
    <h2>恢复示例代码？</h2>
    <p>本节的代码修改会被覆盖，学习进度会保留。</p>
    <div><button class="secondary" @click="confirm?.close()">取消</button><button class="primary" @click="reset">恢复示例</button></div>
  </dialog>
</template>

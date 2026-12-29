<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, Copy, Files, ListChecks, Smartphone, X } from '@lucide/vue'
import type { ProjectTask } from '../course'
import { matchesProjectLine } from '../project-check'

const props = defineProps<{ task: ProjectTask, source: string, kind: 'tauri' | 'qt' | 'dart' | 'flutter', id: string }>()
const emit = defineEmits<{ check: [matched: boolean], locate: [line: number] }>()
const checks = computed(() => (props.task.lines ?? [props.task.line]).map(line => ({
  line, ok: matchesProjectLine(props.task, props.source, line),
})))
const matches = computed(() => checks.value.every(c => c.ok))
watch(matches, value => emit('check', value), { immediate: true })

const dialog = ref<HTMLDialogElement>()
const preview = ref<HTMLDialogElement>()
const title = { qt: 'Qt', tauri: 'Tauri', dart: 'Dart', flutter: 'Flutter' }[props.kind]
const active = ref(props.kind === 'qt' ? 'CMakeLists.txt' : props.task.file)
const command = props.kind === 'dart' ? 'dart run bin/main.dart'
  : props.kind === 'flutter' ? (props.task.file.startsWith('test/') ? 'flutter test' : 'flutter run')
  : 'pnpm tauri dev'
const files = computed(() => ({ [props.task.file]: props.source, ...props.task.files }))
const code = ref<HTMLElement>()
const copyState = ref('')
function select(name: string) {
  active.value = name
  copyState.value = ''
  if (code.value) code.value.scrollTop = 0
}
async function copy() {
  try {
    await navigator.clipboard.writeText(files.value[active.value])
    copyState.value = '已复制'
  } catch {
    if (code.value) window.getSelection()?.selectAllChildren(code.value)
    copyState.value = '已选中，请手动复制'
  }
}
</script>

<template>
  <section class="output project-output" :class="kind + '-output'">
    <div class="tool-row">
      <ListChecks /> 练习验收
      <button class="narrow-toggle" @click="dialog?.showModal()"><Files />工程文件 · {{ Object.keys(files).length }}</button>
      <span class="run-status" :class="{ pending: !matches }" aria-live="polite">
        {{ matches ? '关键行已匹配' : '待修改' }}
      </span>
    </div>
    <div class="project-notes">
      <div v-if="kind !== 'qt'" class="project-lines">
        <span>{{ task.file }}</span>
        <button v-for="check in checks" :key="check.line" :class="{ ok: check.ok }" @click="emit('locate', check.line)">
          <Check v-if="check.ok" />第 {{ check.line }} 行
        </button>
        <button v-if="kind === 'flutter'" class="show-screen" @click="preview?.showModal()">
          <Smartphone />参考界面
        </button>
      </div>
      <strong v-else>第 {{ task.line }} 行</strong>
      <span v-if="kind !== 'qt'">仅对照高亮行。完整工程请在本机执行 {{ command }}。</span>
      <span v-else>只对照这一行的写法，完整工程请在 Qt Creator 中运行。</span>
      <h3>{{ kind === 'dart' ? '预期输出' : '预期效果' }}</h3>
      <pre v-if="kind === 'dart'" class="expected-output">{{ task.outcome }}</pre>
      <p v-else>{{ task.outcome }}</p>
    </div>
    <dialog v-if="kind === 'flutter'" ref="preview" class="overlay flutter-preview" aria-label="Flutter 参考界面" @click.self="preview?.close()">
      <div>
        <div class="find">
          <h2>Flutter 参考界面</h2>
          <button class="icon-button" title="关闭" @click="preview?.close()"><X /></button>
        </div>
        <img :src="'/flutter/' + id + '.png'" alt="本课参考实现在 Flutter 测试环境中的界面">
        <p>参考代码的运行截图，编辑草稿时保持不变。</p>
      </div>
    </dialog>
    <dialog ref="dialog" class="overlay solution project-files" :aria-label="title + ' 工程文件'" @click.self="dialog?.close()">
      <div>
        <div class="find"><h2>{{ title }} 工程文件</h2><button title="关闭" class="icon-button" @click="dialog?.close()"><X /></button></div>
        <p v-if="kind === 'dart'">按原路径保存文件，在项目根目录执行 dart pub get 和 dart run bin/main.dart。{{ task.file }} 为当前草稿。</p>
        <p v-else-if="kind === 'flutter'">使用 Flutter 3.50.4。先执行 flutter create --empty moma_lab，将本节文件按路径放入该项目并覆盖同名文件。执行 flutter pub get 和 {{ command }}。{{ task.file }} 为当前草稿。</p>
        <p v-else-if="kind === 'tauri'">按原路径保存文件，{{ task.file }} 为当前草稿。在工程根目录运行 pnpm install。源码包已配好图标，手动建工程时请先用 pnpm tauri icon logo.png 导入方形图标。运行 pnpm tauri dev 启动桌面应用。</p>
        <p v-else>将下列文件按原名放入同一目录。用 Qt Creator 打开 CMakeLists.txt，选择 Qt 6.8 或更高版本的桌面 Kit，构建并运行。{{ task.file }} 使用你当前的草稿。</p>
        <div class="file-list">
          <select v-if="kind !== 'qt'" :value="active" aria-label="选择工程文件" @change="select(($event.target as HTMLSelectElement).value)">
            <option v-for="(_, name) in files" :key="name" :value="name">{{ name }}</option>
          </select>
          <template v-else><button v-for="(_, name) in files" :key="name" :aria-pressed="name === active" @click="select(name)">{{ name }}</button></template>
          <button class="copy-source" @click="copy"><Check v-if="copyState === '已复制'" /><Copy v-else />{{ copyState || '复制当前文件' }}</button>
        </div>
        <pre ref="code" tabindex="0"><code>{{ files[active] }}</code></pre>
      </div>
    </dialog>
  </section>
</template>

<style>
.expected-output { margin: 4px 0; font: 14px/1.6 monospace; color: var(--ink); background: var(--soft); border-radius: 8px; padding: 8px 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
.project-lines { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin-bottom: 6px; font: 13px/1.6 monospace; }
.project-lines span { overflow-wrap: anywhere; }
.project-lines button { display: inline-flex; align-items: center; color: var(--text); background: var(--soft); padding: 4px 7px; border-radius: 6px; }
.project-lines button.ok, .project-lines button:hover { color: var(--accent); background: var(--tint); }
.project-lines svg { height: 14px; width: 14px; }
.project-lines .show-screen { margin-left: auto; color: var(--native); background: var(--pale); font-weight: 600; padding: 5px 9px; }
.flutter-preview { width: min(94vw, 430px); }
.flutter-preview img { display: block; max-height: 72dvh; max-width: 91%; margin: 0 auto; border-radius: 14px; border: 1px solid var(--line); }
.flutter-preview p { color: var(--text); text-align: center; padding: 12px; font-size: 13px; }
.project-files select { font: 13px/1.5 monospace; max-width: 100%; color: var(--text); background: var(--soft); border: 1px solid var(--line); padding: 8px; border-radius: 8px; }
:is(.tauri-course,.dart-course,.flutter-course) .project-notes { padding-block: 10px; }
:is(.tauri-course,.dart-course,.flutter-course) .project-notes h3 { margin-top: 6px; }
:is(.tauri-course,.dart-course,.flutter-course) .project-files pre { white-space: pre-wrap; overflow-wrap: anywhere; }
:is(.tauri-course,.dart-course,.flutter-course) .file span { text-overflow: ellipsis; overflow: hidden; }
.project-notes { overflow: auto; padding: 16px 20px; color: var(--text); font-size: 14px; line-height: 1.75; }
.project-notes strong { background: var(--tint); color: var(--accent); padding: 4px 8px; border-radius: 6px; font-size: 13px; margin-right: 8px; }
.project-notes h3 { margin: 12px 0 2px; color: var(--ink); font-size: 14px; }
.project-notes p, .project-files p { overflow-wrap: anywhere; }
.project-files { width: min(760px, 94%); }
.project-files p { font-size: 14px; }
.project-files .file-list { display: flex; align-items: center; flex-wrap: wrap; padding: 0 20px 14px; gap: 5px; }
.project-files .file-list button { padding: 7px 9px; font-size: 13px; border-radius: 8px; font-weight: 600; }
.project-files .file-list button:hover { background: var(--soft); }
.project-files .file-list [aria-pressed="true"] { color: var(--accent); background: var(--tint); }
.project-files .copy-source { color: var(--accent); margin-left: auto; display: flex; align-items: center; gap: 6px; }
.project-files .copy-source svg { width: 15px; height: 15px; }
:is(.qt-course,.tauri-course,.dart-course,.flutter-course) .file { min-width: 0; overflow: hidden; white-space: nowrap; }
:is(.qt-course,.tauri-course,.dart-course,.flutter-course) .tool-row button { flex-shrink: 0; }
@media (max-width: 960px) {
  :is(.qt-course,.tauri-course,.dart-course,.flutter-course) .tool-row { padding-inline: 10px; gap: 5px; font-size: 13px; }
  :is(.qt-course,.tauri-course,.dart-course,.flutter-course) .tool-row .primary { padding-inline: 8px; }
}
@media (max-width: 720px) {
  :is(.tauri-course,.dart-course,.flutter-course) .playground { grid-template-rows: 360px 285px; }
}
@media (max-width: 450px) {
  :is(.qt-course,.tauri-course,.dart-course,.flutter-course) .tool-row { padding-inline: 8px; gap: 4px; font-size: 12px; }
  :is(.qt-course,.tauri-course,.dart-course,.flutter-course) .file { gap: 4px; }
  .project-files .file-list { padding-inline: 10px; }
  .project-files .file-list button { font-size: 12px; }
  .project-files p { padding: 13px 16px; }
  .project-notes { padding: 14px; }
}
@media (max-width: 390px) {
  :is(.qt-course,.tauri-course,.dart-course,.flutter-course) .file b, :is(.qt-course,.tauri-course,.dart-course,.flutter-course) .tool-row > svg { display: none; }
}
</style>

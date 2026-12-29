<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { Check, X, Terminal } from '@lucide/vue'
import type { ScriptTask } from '../course'
import { compileScript, scriptFrame, type Compilation } from '../script-engine'
import './script-output.css'

const { task } = defineProps<{ task: ScriptTask }>()
const emit = defineEmits<{ check: [passed: boolean], locate: [line: number, column: number] }>()
const tab = ref<'log' | 'tests' | 'js'>('log')
const frame = ref<HTMLIFrameElement>()
const document = ref('')
const build = shallowRef<Compilation>()
const logs = ref<{ level: string, text: string }[]>([])
const results = shallowRef<string[]>([])
const failure = ref('')
const phase = ref('')
const tests = computed(() => [
  ...task.cases.map(([expression, expected], i) => ({
    expression, target: JSON.stringify(expected), actual: results.value[i],
    ok: results.value[i] === JSON.stringify(expected),
  })),
  ...task.types.map(([expression, target], i) => ({
    expression: '类型 · ' + expression, target,
    actual: build.value?.inferred[i],
    ok: !!build.value?.passed[i],
  })),
])
const orderedTests = computed(() => [...tests.value].sort((a, b) => Number(a.ok) - Number(b.ok)))
const count = computed(() => tests.value.filter(t => t.ok).length)
const passed = computed(() => !phase.value && !failure.value && build.value?.diagnostics.length === 0 && count.value === tests.value.length)
let version = 0
let timeout: number

function stop() {
  clearTimeout(timeout)
  document.value = ''
}
function fail(text: string) {
  stop()
  phase.value = ''
  failure.value = text
  emit('check', false)
}
async function run(source: string) {
  const id = ++version
  stop()
  emit('check', false)
  logs.value = []
  results.value = []
  failure.value = ''
  build.value = undefined
  phase.value = '编译中'
  try {
    const compiled = await compileScript(source, task)
    if (id !== version) return
    build.value = compiled
    if (!compiled.js) {
      phase.value = ''
      if (!compiled.diagnostics.length) fail('没有生成可运行的 JavaScript。')
      return
    }
    phase.value = '运行中'
    document.value = scriptFrame(compiled.js, task)
    timeout = window.setTimeout(() => {
      if (phase.value) fail('执行超过 3 秒，已停止。检查循环条件或未完成的 Promise。')
      else stop()
    }, 3000)
  } catch (error) {
    if (id === version) fail(String(error))
  }
}
function receive({ source, data }: MessageEvent) {
  if (!frame.value || source !== frame.value.contentWindow || !data) return
  if (data.kind === 'log' && typeof data.text === 'string' && logs.value.length < 100) {
    logs.value.push({ level: data.level, text: data.text })
  } else if (data.kind === 'failure') {
    fail(String(data.text))
  } else if (data.kind === 'done' && Array.isArray(data.results)) {
    results.value = data.results
    phase.value = ''
    emit('check', passed.value)
  }
}
onMounted(() => window.addEventListener('message', receive))
onUnmounted(() => {
  version++
  stop()
  window.removeEventListener('message', receive)
})
defineExpose({ run })
</script>

<template>
  <section class="output script-output">
    <div class="tool-row">
      <button :aria-pressed="tab === 'log'" @click="tab = 'log'"><Terminal />控制台
        <b v-if="build?.diagnostics.length">{{ build.diagnostics.length }}</b>
      </button>
      <button :aria-pressed="tab === 'tests'" @click="tab = 'tests'">用例 {{ count }}/{{ tests.length }}</button>
      <button v-if="task.lang === 'ts'" :aria-pressed="tab === 'js'" @click="tab = 'js'">编译后 JS</button>
      <span class="run-status" :class="{ pending: !passed, error: failure || build?.diagnostics.length }" aria-live="polite">
        {{ phase || (failure ? '运行出错' : build?.diagnostics.length ? '代码诊断' : passed ? '检查通过' : '待完善') }}
      </span>
    </div>
    <div v-if="tab === 'log'" class="script-pane" tabindex="0">
      <button v-for="(d, i) in build?.diagnostics" :key="i" class="diagnostic" title="定位到编辑器"
        @click="emit('locate', d.line, d.column)">第 {{ d.line }} 行 · 列 {{ d.column }}　{{ d.message }}</button>
      <pre v-for="(log, i) in logs" :key="i" :class="['log-line', log.level]">{{ log.text }}</pre>
      <p v-if="failure" class="diagnostic">{{ failure }}</p>
      <p v-else-if="!logs.length && !build?.diagnostics.length" class="console-hint">
        {{ phase ? phase + '…' : '用 console.log() 观察中间结果，点「用例」检查边界输入。' }}
      </p>
    </div>
    <div v-else-if="tab === 'tests'" class="script-pane tests" tabindex="0">
      <p v-if="failure || build?.diagnostics.length" class="diagnostic">请先查看控制台，处理诊断或运行错误。</p>
      <div v-for="test in orderedTests" :key="test.expression" class="test-row" :class="{ ok: test.ok }">
        <Check v-if="test.ok" /><X v-else />
        <div><code>{{ test.expression }}</code>
          <p>期望 <code>{{ test.target }}</code>　<span v-if="!test.ok">实际 <code>{{ test.actual ?? '尚未运行' }}</code></span></p>
        </div>
      </div>
    </div>
    <div v-else class="script-pane emitted" tabindex="0">
      <pre>{{ build?.js || phase || '请先修复语法错误。' }}</pre>
    </div>
    <iframe v-if="document" ref="frame" hidden title="隔离运行环境" sandbox="allow-scripts" :srcdoc="document"></iframe>
  </section>
</template>

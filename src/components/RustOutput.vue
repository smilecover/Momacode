<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { rustLanguage } from '@codemirror/lang-rust'
import { Check, Terminal, X } from '@lucide/vue'
import type { RustTask } from '../course'
import { rustTestResult, withRustTests } from '../rust-tests'
import { rustDiagnostic } from '../rust-diagnostics'

const { task, source, desktop } = defineProps<{ task: RustTask, source: string, desktop: boolean }>()
const emit = defineEmits<{ check: [passed: boolean], locate: [line: number, column: number] }>()
interface Result { compiled: boolean, success: boolean, stdout: string, stderr: string }
const consent = ref<HTMLDialogElement>()
const tab = ref<'cases' | 'log'>('cases')
const result = ref<Result>()
const busy = ref(false)
const testing = ref(false)
const requestedTest = ref(false)
const info = ref('')
const syntax = ref<{ line: number, column: number }>()
let revision = 0

watch(() => source, () => {
  revision++
  result.value = undefined
  info.value = ''
  syntax.value = undefined
  emit('check', false)
})
const diagnostics = computed(() => (result.value?.stderr ?? '').split('\n').filter(Boolean).map(rustDiagnostic))
const checks = computed(() => task.cases.map(([expression, expected], i) => {
  const output = testing.value && result.value?.compiled ? result.value.stdout : ''
  return { expression, expected, ...rustTestResult(output, i + 1) }
}))
const passed = computed(() => result.value?.success && checks.value.every(test => test.ok))
const status = computed(() => {
  if (busy.value) return testing.value ? '正在测试' : '正在运行'
  if (!desktop) return syntax.value ? '语法提示' : '语法预习'
  if (!result.value) return '等待运行'
  if (!result.value.compiled) return '编译失败'
  if (!testing.value) return result.value.success ? '运行完成' : '运行出错'
  return passed.value ? '测试通过' : '测试未通过'
})

function request(test: boolean) {
  if (busy.value) return
  if (!desktop) {
    tab.value = 'log'
    syntax.value = undefined
    const cursor = rustLanguage.parser.parse(source).cursor()
    do {
      if (!cursor.type.isError) continue
      const before = source.slice(0, cursor.from)
      syntax.value = { line: before.split('\n').length, column: cursor.from - before.lastIndexOf('\n') }
      break
    } while (cursor.next())
    info.value = syntax.value ? '请检查附近的括号、表达式和分号。' : '编辑器未发现明显的语法问题。请在桌面版运行 rustc 检查类型和借用。'
    return
  }
  requestedTest.value = test
  consent.value?.showModal()
}

async function execute() {
  consent.value?.close()
  const id = revision
  testing.value = requestedTest.value
  busy.value = true
  tab.value = 'log'
  info.value = ''
  result.value = undefined
  emit('check', false)
  try {
    const output = await invoke<Result>('rust_exercise', {
      source: testing.value ? withRustTests(source, task.cases) : source,
      test: testing.value,
    })
    if (id !== revision) return
    result.value = output
    emit('check', !!passed.value)
    if (checks.value.some(item => item.ok !== undefined)) tab.value = 'cases'
  } catch (error) {
    if (id === revision) info.value = String(error)
  } finally {
    busy.value = false
  }
}
defineExpose({ request })
</script>

<template>
  <section class="output script-output rust-output">
    <div class="tool-row">
      <button :aria-pressed="tab === 'log'" @click="tab = 'log'"><Terminal />控制台</button>
      <button :aria-pressed="tab === 'cases'" @click="tab = 'cases'">用例 {{ checks.length }}</button>
      <span class="run-status" :class="{ pending: !result, error: result && !result.success }" aria-live="polite">{{ status }}</span>
    </div>
    <div v-if="tab === 'cases'" class="script-pane tests" tabindex="0">
      <p class="console-hint">{{ desktop ? '「本机运行」查看 main 输出，「本机测试」逐条验证下列断言。' : '当前可检查语法。编译、运行和测试请使用桌面版。' }}</p>
      <div v-for="(item, i) in checks" :key="i" class="test-row" :class="{ ok: item.ok }">
        <Check v-if="item.ok" /><X v-else-if="item.ok === false" /><b v-else>{{ i + 1 }}</b>
        <div>
          <code>{{ item.expression }}</code><p>期望 <code>{{ item.expected }}</code></p>
          <p v-if="item.actual" class="error">实际 <code>{{ item.actual }}</code></p>
          <p v-else-if="item.ok === false" class="error">请查看控制台</p>
        </div>
      </div>
    </div>
    <div v-else class="script-pane" tabindex="0">
      <p v-if="busy" class="console-hint">正在调用本机 rustc…</p>
      <button v-if="syntax" class="diagnostic" @click="emit('locate', syntax.line, syntax.column)">第 {{ syntax.line }} 行 · 第 {{ syntax.column }} 列</button>
      <p v-if="info" class="console-hint">{{ info }}</p>
      <template v-if="result">
        <template v-for="(item,i) in diagnostics" :key="i">
          <button v-if="item.line && item.line <= source.split('\n').length" class="diagnostic"
            :class="{ warning: item.warning }" @click="emit('locate', item.line, item.column)">
            <strong v-if="item.hint">{{ item.hint }}</strong>{{ item.text }}
          </button>
          <pre v-else>{{ item.text }}</pre>
        </template>
        <pre v-if="result.stdout">{{ result.stdout }}</pre>
        <p v-if="!result.stdout && !result.stderr" class="console-hint">程序已结束，没有输出。</p>
      </template>
      <p v-else-if="!busy && !info" class="console-hint">{{ desktop ? '使用 Ctrl + Enter 运行当前代码。需要 Rust 2024 工具链和链接器。' : '点击「检查语法」查找语法问题。桌面版支持本机编译和测试。' }}</p>
    </div>
  </section>
  <dialog ref="consent" class="overlay reset-box">
    <h2>{{ requestedTest ? '在本机运行测试？' : '在本机运行 Rust 程序？' }}</h2>
    <p>将调用 rustc 编译并以当前用户权限执行代码。程序可以访问本机文件和网络。请只运行你信任的代码。</p>
    <div><button class="secondary" autofocus @click="consent?.close()">取消</button>
      <button class="primary" @click="execute">{{ requestedTest ? '确认测试' : '确认运行' }}</button>
    </div>
  </dialog>
</template>

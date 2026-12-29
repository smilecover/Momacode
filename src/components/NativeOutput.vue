<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { cppLanguage } from '@codemirror/lang-cpp'
import { rustLanguage } from '@codemirror/lang-rust'
import { Check, Terminal, X } from '@lucide/vue'
import type { RustTask, CTask } from '../course'
import { rustTestResult, withRustTests } from '../rust-tests'
import { compilerDiagnostic } from '../compiler-diagnostics'

const { task, source, desktop } = defineProps<{ task: RustTask | CTask, source: string, desktop: boolean }>()
const language = 'lang' in task ? task.lang : 'rust'
const compiler = { c: 'clang', cpp: 'clang++', rust: 'rustc' }[language]
const label = { c: 'C17', cpp: 'C++20', rust: 'Rust' }[language]
const input = ref(language === 'rust' ? '' : task.cases[0][0])
const emit = defineEmits<{ check: [passed: boolean], locate: [line: number, column: number] }>()
interface Result { compiled: boolean, success: boolean, stdout: string, stderr: string }
const consent = ref<HTMLDialogElement>()
const tab = ref<'cases' | 'log'>('cases')
const results = ref<Result[]>([])
const result = computed(() => results.value[0])
const stdin = (s: string) => s && !s.endsWith('\n') ? s + '\n' : s
const busy = ref(false)
const testing = ref(false)
const requestedTest = ref(false)
const info = ref('')
const syntax = ref<{ line: number, column: number }>()
let revision = 0

watch([() => source, input], () => {
  revision++
  results.value = []
  info.value = ''
  syntax.value = undefined
  emit('check', false)
})
const diagnostics = computed(() => results.value.flatMap(r => r.stderr.split('\n')).filter(Boolean).map(compilerDiagnostic))
const checks = computed(() => task.cases.map(([expression, expected], i) => {
  if (language !== 'rust') {
    const run = testing.value && result.value?.compiled ? results.value[i] : undefined
    const actual = run && run.stdout.replace(/\r\n/g, '\n').replace(/\n$/, '')
    return { expression, expected, actual, ok: run && run.success && actual === expected }
  }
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
    const cursor = (language === 'rust' ? rustLanguage : cppLanguage).parser.parse(source).cursor()
    do {
      if (!cursor.type.isError) continue
      const before = source.slice(0, cursor.from)
      syntax.value = { line: before.split('\n').length, column: cursor.from - before.lastIndexOf('\n') }
      break
    } while (cursor.next())
    info.value = syntax.value ? '编辑器无法解析此处，请检查括号、表达式和分号。部分语法需用桌面版编译确认。' : '编辑器未发现明显的语法问题。请在桌面版使用 ' + compiler + ' 确认编译结果。'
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
  results.value = []
  emit('check', false)
  try {
    const output = language === 'rust'
      ? [await invoke<Result>('rust_exercise', {
          source: testing.value ? withRustTests(source, task.cases) : source, test: testing.value,
        })]
      : await invoke<Result[]>('c_exercise', {
          source, cpp: language === 'cpp',
          inputs: testing.value ? task.cases.map(([value]) => stdin(value)) : [stdin(input.value)],
        })
    if (id !== revision) return
    results.value = output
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
  <section class="output script-output native-output" :class="{ 'rust-output': language === 'rust' }">
    <div class="tool-row">
      <button :aria-pressed="tab === 'log'" @click="tab = 'log'"><Terminal />控制台</button>
      <button :aria-pressed="tab === 'cases'" @click="tab = 'cases'">用例 {{ checks.length }}</button>
      <span class="run-status" :class="{ pending: !result, error: result && (!result.success || (testing && !passed)) }" aria-live="polite">{{ status }}</span>
    </div>
    <div v-if="tab === 'cases'" class="script-pane tests" tabindex="0">
      <p class="console-hint">{{ desktop && language !== 'rust' ? '控制台可改标准输入，默认用第一组。本机测试逐组对比输出，忽略末尾一个换行。' : desktop ? '「本机运行」查看 main 输出，「本机测试」逐条验证下列断言。' : '当前可检查语法。编译、运行和测试请使用桌面版。' }}</p>
      <div v-for="(item, i) in checks" :key="i" class="test-row" :class="{ ok: item.ok }">
        <Check v-if="item.ok" /><X v-else-if="item.ok === false" /><b v-else>{{ i + 1 }}</b>
        <div>
          <template v-if="language !== 'rust'">输入 </template><code>{{ item.expression || '（空）' }}</code><p>期望 <code>{{ item.expected || '（空）' }}</code></p>
          <p v-if="item.ok === false && item.actual !== undefined" class="error">实际 <code>{{ item.actual || '（空）' }}</code></p>
          <p v-else-if="item.ok === false" class="error">请查看控制台</p>
        </div>
      </div>
    </div>
    <div v-else class="script-pane" tabindex="0">
      <label v-if="desktop && language !== 'rust'" class="stdin">标准输入
        <textarea v-model="input" rows="2" spellcheck="false" :disabled="busy" placeholder="留空时程序直接读到 EOF"></textarea>
      </label>
      <p v-if="busy" class="console-hint">正在调用本机 {{ compiler }}…</p>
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
        <template v-if="testing && language !== 'rust' && result.compiled">
          <pre v-for="(run, i) in results" :key="i">用例 {{ i + 1 }} · {{ run.success ? '正常退出' : '失败' }}  {{ run.stdout }}</pre>
        </template>
        <pre v-else-if="result.stdout">{{ result.stdout }}</pre>
        <p v-if="!testing && !result.stdout && !result.stderr" class="console-hint">{{ result.success ? '程序已结束，没有输出。' : '程序异常结束或返回非零状态。' }}</p>
      </template>
      <p v-else-if="!busy && !info" class="console-hint">{{ desktop ? '使用 Ctrl + Enter 运行当前代码。需要 ' + compiler + ' 和对应工具链。' : '点击「检查语法」查找语法问题。桌面版支持本机编译和测试。' }}</p>
    </div>
  </section>
  <dialog ref="consent" class="overlay reset-box">
    <h2>{{ requestedTest ? '在本机运行测试？' : '在本机运行 ' + label + ' 程序？' }}</h2>
    <p>将调用 {{ compiler }} 编译并以当前用户权限执行代码。程序可以访问本机文件和网络。请只运行你信任的代码。</p>
    <div><button class="secondary" autofocus @click="consent?.close()">取消</button>
      <button class="primary" @click="execute">{{ requestedTest ? '确认测试' : '确认运行' }}</button>
    </div>
  </dialog>
</template>

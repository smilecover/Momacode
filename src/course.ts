interface Guide {
  detail: string
  pitfall: string
  solution: string
}

export type CssCheck = [selector: string, property: string, expected: string, viewport?: number]

export interface ScriptTask extends Guide {
  lang: 'js' | 'ts'
  explore: string
  cases: [expression: string, expected: unknown][]
  types: [expression: string, expectedType: string][]
}

export interface RustTask extends Guide {
  explore: string
  cases: [expression: string, expected: string][]
}

export interface CTask extends Guide {
  lang: 'c' | 'cpp'
  explore: string
  cases: [stdin: string, stdout: string][]
}

export interface ProjectTask extends Guide {
  lines?: number[]
  file: string
  files: Record<string, string>
  outcome: string
  explore: string
  line: number
}

export interface Lesson {
  mobile?: ProjectTask & { kind: 'dart' | 'flutter' }
  qt?: ProjectTask
  tauri?: ProjectTask
  id: string
  chapter: number
  number: number
  title: string
  minutes: number
  explanation: string
  task: string
  code: string
  question: string
  options: string[]
  answer: number
  reason: string
  rust?: RustTask
  native?: CTask
  script?: ScriptTask
  html?: Guide & {
    selector: string
    text?: string
  }
  css?: Guide & {
    markup: string
    checks: CssCheck[]
  }
}

function example(script: string, template: string, style = '') {
  const body = template.trim().split('\n').map(line => '  ' + line).join('\n')
  return `<script setup>
${script.trim()}
</script>

<template>
${body}
</template>` + (style ? `\n\n<style>\n${style}\n</style>` : '')
}

function lesson(
  title: string, minutes: number, explanation: string, task: string, code: string,
  question: string, options: string[], answer: number, reason: string,
) {
  return { title, minutes, explanation, task, code, question, options, answer, reason }
}

export function chapter(number: number, title: string, summary: string, entries: Omit<Lesson, 'chapter' | 'number' | 'id'>[]) {
  const lessons: Lesson[] = entries.map((item, i) => ({
    ...item, chapter: number, number: i + 1, id: `${number}-${i + 1}`,
  }))
  return { number, title, summary, lessons, minutes: lessons.reduce((sum, l) => sum + l.minutes, 0) }
}

export const chapters = [
  chapter(1, '初识 Vue 3', '写出第一个 Vue 单文件组件', [
    lesson('你的第一个 Vue 组件', 5,
      '一个 .vue 文件可以同时放逻辑、页面结构和样式。在 <script setup> 顶层声明的变量，能直接在 <template> 中使用。双花括号会把表达式的值显示成文字。',
      '把小墨换成你的名字，再把样式中的颜色改为 #7355dd，看看问候语发生了什么变化。',
      example("const name = '小墨'", `<h2>你好，{{ name }}！</h2>
<p>欢迎来到 Vue 3 的世界。</p>`, 'h2 { color: #029976; }'),
      '在模板里，怎样显示变量 name 的值？', ['{ name }', '{{ name }}', '"name"'], 1,
      '双花括号是文本插值的语法，里面可以写变量或简单的 JavaScript 表达式。'),
    lesson('让数据驱动页面', 6,
      '用 ref 创建一个可响应变化的值。在模板里使用顶层的 ref 时，Vue 会自动取出它的值。点击按钮更新数据后，对应的文字也会更新。',
      '试着让初始值为 10，每次点击增加 2。再加一个减 1 的按钮。',
      example(`import { ref } from 'vue'

const count = ref(0)`, `<h2>已点击 {{ count }} 次</h2>
<button @click="count++">点我 +1</button>`),
      '点击一次原始示例的按钮后，页面会显示什么？', ['已点击 1 次', '已点击 0 次', '已点击 count 次'], 0,
      '模板读取了响应式的 count。它的值改变后，Vue 会更新用到它的视图。'),
    lesson('模板中的表达式', 5,
      '插值中可以使用算术、方法调用和三元表达式。每个插值需要得到一个值，不能把 if 语句或变量声明直接写进去。',
      '把目标改成 4 节，添加一个插值来显示还剩多少节。',
      example(`const total = 8
const done = 3`, `<h2>进度 {{ done / total * 100 }}%</h2>
<p>{{ done >= total ? '已完成' : '继续加油' }}</p>`),
      '下面哪一项可以直接写在双花括号里？', ['let x = 2', 'if (done) {}', 'total - done'], 2,
      '相减会产生一个值，而声明和 if 都是语句。'),
    lesson('绑定属性与样式', 6,
      'v-bind 把表达式的结果绑定到 HTML 属性。冒号是 v-bind: 的简写。绑定 class 时可以传入对象，用布尔值控制某个类名是否生效。',
      '把 active 的初始值改成 true，尝试修改选中时的样式。',
      example(`import { ref } from 'vue'
const active = ref(false)`, `<button :class="{ chosen: active }"
  :aria-pressed="active" @click="active = !active">
  {{ active ? '已选中' : '选我' }}
</button>`, '.chosen { background: #7552d6; }'),
      '哪个写法会让 title 跟随变量 tip 变化？', ['title="tip"', ':title="tip"', 'title="{{ tip }}"'], 1,
      '冒号使属性值作为表达式执行，普通 title="tip" 只是固定字符串。'),
  ]),
  chapter(2, '模板语法与指令', '控制显示、循环与表单绑定', [
    lesson('条件渲染 v-if', 5,
      'v-if 为真时才创建元素，紧随其后的 v-else 提供另一种界面。v-show 则保留元素，只切换它的 CSS 显示状态。',
      '点击切换，观察两条文字。把第二行的 v-show 改成 v-if，想想它们对 DOM 的影响。',
      example(`import { ref } from 'vue'
const open = ref(false)`, `<button @click="open = !open">切换</button>
<p v-if="open">门开了</p>
<p v-else>门关着</p>
<small v-show="open">欢迎进来！</small>`),
      '希望元素始终留在 DOM 中，应该用哪个指令？', ['v-show', 'v-else', 'v-if'], 0,
      'v-show 通过 display 控制显示状态，切换时不会销毁元素。'),
    lesson('列表渲染 v-for', 7,
      'v-for 为数组中的每个元素生成一份模板。列表会重排时，给每项设置稳定且唯一的 key，Vue 就能识别出哪个节点属于哪条数据。',
      '给数组增加一门课并设置新的 id。点一下倒序，观察顺序变化。',
      example(`import { ref } from 'vue'
const courses = ref([
  { id: 1, name: 'HTML' },
  { id: 2, name: 'Vue' },
])`, `<button @click="courses.reverse()">倒序</button>
<p v-for="item in courses" :key="item.id">
  {{ item.name }}
</p>`),
      '列表可能重新排序，哪个 key 更合适？', ['数组下标', '随机数', '每条记录固定的唯一 id'], 2,
      '下标随位置变化，随机数每次都不同。固定的 id 才能代表数据的身份。'),
    lesson('事件处理与修饰符', 6,
      '@ 是 v-on: 的简写，可以把点击、输入或提交事件交给函数处理。.prevent 会阻止浏览器的默认行为，.once 会让监听器只执行一次。',
      '给提交按钮外的 form 加上 .once，提交两次看看计数是否还会增加。',
      example(`import { ref } from 'vue'
const times = ref(0)
function submit() {
  times.value++
}`, `<form @submit.prevent="submit">
  <button>提交</button>
</form>
<p>已提交 {{ times }} 次</p>`),
      '阻止表单默认提交行为要用什么？', ['.stop', '.prevent', '.once'], 1,
      '.prevent 会调用 preventDefault()，.stop 控制的是事件传播。'),
    lesson('表单双向绑定 v-model', 7,
      'v-model 把表单控件的值与数据关联起来。输入会更新数据，数据变化也会更新输入框。.trim 可以去掉首尾空白。',
      '输入带空格的名字，观察长度。去掉 .trim 再试一次。',
      example(`import { ref } from 'vue'
const name = ref('小墨')`, `<input v-model.trim="name" placeholder="你的名字">
<p>{{ name }} · {{ name.length }} 个字符</p>
<button @click="name = ''">清空</button>`),
      '把 name 改为空字符串后，绑定的输入框会怎样？', ['同步清空', '保留原文字', '自动禁用'], 0,
      'v-model 同时处理数据到控件和控件到数据这两个方向的同步。'),
  ]),
  chapter(3, '响应式基础', '让页面随数据变化自动更新', [
    lesson('用 ref 保存状态', 5,
      'ref 返回一个带有 value 属性的对象。在脚本里读写它需要 .value，模板中的顶层 ref 可以直接使用。',
      '试着在脚本里写一个 reset 函数，把分数重置为 0，再用按钮调用它。',
      example(`import { ref } from 'vue'
const score = ref(50)
function add() {
  score.value += 10
}`, `<h2>得分 {{ score }}</h2>
<button @click="add">加 10 分</button>`),
      '在 JavaScript 函数里，如何把 score 加 1？', ['score++', 'score.value++', 'score.set(1)'], 1,
      'score 是一个 ref 对象，改动它的 value 才会更新数值。'),
    lesson('用 reactive 组织数据', 6,
      'reactive 通过代理跟踪对象属性的读写。对象中相关的状态可以放在一起。直接解构出来的基础类型值不会继续跟随原属性变化。',
      '试着给 profile 添加 level 属性，在模板里展示它并用按钮升级。',
      example(`import { reactive } from 'vue'
const profile = reactive({
  name: '小墨', stars: 2
})`, `<h2>{{ profile.name }} · {{ profile.stars }} 星</h2>
<button @click="profile.stars++">收集一颗星</button>`),
      'profile 是 reactive 对象，如何更新星星数？', ['profile.value.stars++', 'profile.set(1)', 'profile.stars++'], 2,
      'reactive 对象直接通过属性访问和赋值，无需再写 .value。'),
    lesson('计算属性 computed', 7,
      'computed 从响应式数据推导出新值。依赖不变时会复用上一次计算结果。它适合求和、筛选等纯计算，避免手动同步多个变量。',
      '把单价改为 15，再加一个计算属性，显示打八折后的总价。',
      example(`import { ref, computed } from 'vue'
const count = ref(2)
const total = computed(() => count.value * 12)`, `<input type="number" min="1" v-model.number="count">
<h2>合计 ¥{{ total }}</h2>`),
      '示例中的 total 什么时候需要重新计算？', ['count 改变后再次读取时', '每次点击页面时', '固定每秒一次'], 0,
      '计算属性追踪 getter 中读取的响应式依赖，依赖变化后，在下次读取时重新求值。'),
    lesson('侦听变化 watch', 7,
      'watch 在指定的数据源发生变化时执行回调。回调可以收到新值和旧值，适合记录变化、保存数据等副作用。',
      '输入一段文字，再清空它。试着让记录同时显示变化前后的长度。',
      example(`import { ref, watch } from 'vue'
const text = ref('Vue')
const log = ref('等待输入')
watch(text, (next, prev) => {
  log.value = prev + ' → ' + next
})`, `<input v-model="text">
<p>{{ log }}</p>`),
      '哪一项更适合用 watch？', ['求两个价格之和', '数据变化时写入缓存', '显示名字的首字母'], 1,
      '写入缓存是副作用，使用 watch 能把它和纯粹的派生计算分开。'),
  ]),
  chapter(4, '组件与通信', '用属性和事件传递数据', [
    lesson('复用一个组件', 6,
      '组件把独立的界面和逻辑封装起来。这里用 defineComponent 在同一文件内声明小组件。每个实例都会执行自己的 setup，所以它们有各自的计数。',
      '添加第三个 Counter，依次点击三个按钮，观察各自的数字。',
      example(`import { defineComponent, ref } from 'vue'

const Counter = defineComponent({
  setup() {
    const n = ref(0)
    return { n }
  },
  template: '<button @click="n++">{{ n }} 次</button>'
})`, `<Counter />
<Counter />`),
      '为什么两个计数器可以独立变化？', ['标签名不同', '它们没有响应式数据', '每个实例有独立的 setup 状态'], 2,
      '组件每次创建实例都会调用 setup，创建一个新的 n。'),
    lesson('通过 Props 传值', 6,
      '父组件通过属性向子组件传递数据，子组件通过 props 声明要接收的值。子组件应把 props 当作只读输入，让父组件负责更新。',
      '改变输入框的内容，看看子组件是否同步变化。再加一个传固定名字的子组件。',
      example(`import { ref, defineComponent } from 'vue'
const name = ref('小墨')
const Badge = defineComponent({
  props: { label: String },
  template: '<h2>你好，{{ label }}</h2>'
})`, `<input v-model="name">
<Badge :label="name" />`),
      '哪个写法把变量 name 的当前值传给 label？', [':label="name"', 'label="name"', '@label="name"'], 0,
      'v-bind 的简写是冒号。没有冒号时传入的是固定字符串 name。'),
    lesson('用事件通知父组件', 7,
      '子组件通过 emit 发送事件和数据，父组件用 @事件名 监听。例子里的 $event 就是子组件发出的第一个参数。',
      '把按钮每次发出的数量改为 5，并同步改掉按钮文案。',
      example(`import { ref, defineComponent } from 'vue'
const points = ref(0)
const Reward = defineComponent({
  emits: ['earn'],
  template: \`<button @click="$emit('earn', 2)">+2</button>\`
})`, `<h2>积分 {{ points }}</h2>
<Reward @earn="points += $event" />`),
      '原始例子中，父组件收到的 $event 是什么？', ['鼠标事件', '数字 2', '字符串 earn'], 1,
      '这里监听的是组件自定义事件，发出的载荷是 2。'),
    lesson('用插槽组合内容', 6,
      '插槽为父组件提供一块可以自由填入内容的区域。没有传入内容时，子组件可以显示 slot 标签里的后备内容。',
      '把第一个提示框换成加粗文字，再为第二个提示框填入你自己的内容。',
      example(`import { defineComponent } from 'vue'
const Note = defineComponent({
  template: '<aside><slot>暂无提示</slot></aside>'
})`, `<Note>按下按钮开始练习</Note>
<Note />`, 'aside { padding: 12px; background: #dbf9ee; color: #175d4a; margin: 8px; border-radius: 10px; }'),
      '原始例子中第二个 Note 显示什么？', ['第一个提示的内容', '空白', '暂无提示'], 2,
      '没有提供默认插槽的内容时，Vue 会使用 slot 里面的后备内容。'),
  ]),
  chapter(5, '组合式 API 进阶', '管理生命周期，复用逻辑', [
    lesson('挂载与卸载', 6,
      'onMounted 在组件首次挂载后执行，适合启动定时器。使用 onUnmounted 清理资源，避免组件离开后仍在工作。',
      '让计时器从 10 开始，每秒减少 1，到 0 时清除定时器。',
      example(`import { ref, onMounted, onUnmounted } from 'vue'
const seconds = ref(0)
let timer
onMounted(() => {
  timer = setInterval(() => seconds.value++, 1000)
})
onUnmounted(() => clearInterval(timer))`, '<h2>已运行 {{ seconds }} 秒</h2>'),
      '清理组件创建的定时器应该用哪个钩子？', ['onMounted', 'onUnmounted', 'onUpdated'], 1,
      '在卸载钩子中清理定时器和手动添加的监听器，可以避免资源泄露。'),
    lesson('模板引用与焦点', 6,
      '模板里的 ref 属性可以把真实的 DOM 节点交给脚本。组件挂载之前引用可能为空，调用方法前要检查节点是否存在。',
      '单击按钮把焦点移到输入框。再加一个按钮，调用 blur() 让输入框失焦。',
      example(`import { ref } from 'vue'
const field = ref(null)
function focusInput() {
  field.value?.focus()
}`, `<input ref="field" placeholder="在这里输入">
<button @click="focusInput">聚焦</button>`),
      'field 在挂载之前的初始值是什么？', ['输入框的文字', '一个 DOM 元素', 'null'], 2,
      '脚本使用 ref(null) 初始化引用，节点挂载后 Vue 才写入元素。'),
    lesson('等待视图更新 nextTick', 7,
      'Vue 会合并同一轮里的 DOM 更新。修改状态后，先 await nextTick()，就可以访问更新后的页面，例如刚通过 v-if 显示的输入框。',
      '试着去掉 await nextTick() 后重新运行，比较首次点击时光标的位置。',
      example(`import { ref, nextTick } from 'vue'
const editing = ref(false)
const field = ref(null)
async function edit() {
  editing.value = true
  await nextTick()
  field.value?.focus()
}`, `<button @click="edit">编辑</button>
<input v-if="editing" ref="field">`),
      'nextTick() 在这里等待什么？', ['Vue 刷新 DOM', '一秒钟', '下一个点击事件'], 0,
      '它等待已排队的 DOM 更新完成，让新创建的元素能够被访问。'),
    lesson('封装组合式函数', 8,
      '把使用响应式状态的逻辑提取为以 use 开头的函数，就可以在多个组件中复用。将状态建在函数内部，每次调用都会得到独立的状态。',
      '在 useCounter 里加入 reset 方法，把计数恢复到传入的初始值。',
      example(`import { ref } from 'vue'
function useCounter(start) {
  const count = ref(start)
  const add = () => count.value++
  return { count, add }
}
const { count, add } = useCounter(5)`, '<button @click="add">计数 {{ count }}</button>'),
      '如何让每次调用都创建独立的计数？', ['把 count 放到全局', '在函数内创建 ref', '把初始值都设为 0'], 1,
      '每次调用函数都会创建新的 ref，初始值是否相同并不影响独立性。'),
  ]),
  chapter(6, '实战：任务清单', '添加、筛选并保存任务', [
    lesson('添加第一条任务', 7,
      '用一个 ref 收集输入，另一个 ref 保存任务数组。提交表单后先检查是否为空，再把新内容加入数组，最后清空输入框。',
      '给输入框添加长度限制，再让新任务出现在列表最上面。',
      example(`import { ref } from 'vue'
const text = ref('')
const tasks = ref(['学习 Vue'])
function add() {
  if (!text.value) return
  tasks.value.push(text.value)
  text.value = ''
}`, `<form @submit.prevent="add">
  <input v-model.trim="text" placeholder="新任务">
  <button>添加</button>
</form>
<p v-for="(item, i) in tasks" :key="i">{{ item }}</p>`),
      '如何避免保存只包含空格的任务？', ['加上 :key', '使用 v-show', '用 .trim 并检查空字符串'], 2,
      '先去掉首尾空白，再在提交函数里判断是否有实际输入。'),
    lesson('完成和移除任务', 7,
      '给每项任务添加唯一标识和完成状态。复选框直接绑定 done，删除时用 filter 保留其他 id 的任务。',
      '给已完成的任务增加删除线。可以通过 :class 绑定 done，再补充一段样式。',
      example(`import { ref } from 'vue'
const tasks = ref([
  { id: 1, title: '整理笔记', done: false },
  { id: 2, title: '练习指令', done: true }
])
function remove(id) {
  tasks.value = tasks.value.filter(t => t.id !== id)
}`, `<p v-for="t in tasks" :key="t.id">
  <input type="checkbox" v-model="t.done">
  {{ t.title }}
  <button @click="remove(t.id)">删除</button>
</p>`),
      'filter 中 t.id !== id 会保留哪些任务？', ['除目标以外的任务', '只有目标任务', '仅已完成的任务'], 0,
      'filter 保留条件为真的项，所以与目标 id 相同的项会被移除。'),
    lesson('筛选未完成的任务', 7,
      '保留完整的原始列表，用 computed 根据筛选开关生成展示列表。取消筛选后，原来的数据仍然存在。',
      '再定义一个计算属性，显示还剩多少项任务没有完成。',
      example(`import { ref, computed } from 'vue'
const pending = ref(false)
const tasks = ref([
  { id: 1, title: '读文档', done: true },
  { id: 2, title: '做练习', done: false }
])
const shown = computed(() => pending.value
  ? tasks.value.filter(t => !t.done)
  : tasks.value)`, `<label><input type="checkbox" v-model="pending"> 只看未完成</label>
<p v-for="t in shown" :key="t.id">{{ t.title }}</p>`),
      '为什么筛选时不直接覆盖 tasks？', ['数组不允许赋值', '要保留完整数据以便切换', 'computed 只能返回数组'], 1,
      '筛选结果是从原始状态推导出来的。保留原数组，随时可以切换回全部任务。'),
    lesson('保存你的任务清单', 10,
      '将任务数组转成 JSON 字符串保存，启动时再读取。deep 选项让 watch 也能发现内部属性的变化。练习区提供独立的本地存储，和你的学习记录分开。',
      '添加并勾选任务，点击运行确认数据仍在。最后挑战一下，把上一节的筛选开关也加进来。',
      example(`import { ref, watch } from 'vue'
const key = 'tasks'
const saved = localStorage.getItem(key)
const tasks = ref(saved ? JSON.parse(saved) : [])
const text = ref('')

function add() {
  if (!text.value) return
  tasks.value.push({
    id: Date.now(), title: text.value, done: false
  })
  text.value = ''
}

watch(tasks, list => {
  localStorage.setItem(key, JSON.stringify(list))
}, { deep: true })`, `<form @submit.prevent="add">
  <input v-model.trim="text" placeholder="新任务">
  <button>添加</button>
</form>
<p v-for="(t, i) in tasks" :key="t.id">
  <input type="checkbox" v-model="t.done">
  {{ t.title }}
  <button @click="tasks.splice(i, 1)">删除</button>
</p>
<small v-if="!tasks.length">从一条任务开始吧</small>`),
      '勾选任务也能触发保存，关键在于哪项设置？', ['immediate: true', 'once: true', 'deep: true'], 2,
      '深度侦听会追踪嵌套的 done 属性变化。你已经把响应式数据、指令和侦听器组合成了一个完整的小应用。'),
  ]),
]

export const lessons = chapters.flatMap(c => c.lessons)
export const pad = (value: number) => String(value).padStart(2, '0')

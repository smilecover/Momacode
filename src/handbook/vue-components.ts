import { group } from './entry'

const file = group('vue3', '单文件组件')
const tag = group('vue3', '特殊元素')
const builtin = group('vue3', '内置组件')
const custom = group('vue3', '组件通信')
const attr = group('vue3', '特殊属性')

export function demo(script: string, markup: string, css = '') {
  return '<script setup>\n' + script + '\n</script>\n\n<template>\n  ' + markup.replace(/\n/g, '\n  ') +
    '\n</template>' + (css ? '\n\n<style>\n' + css + '\n</style>' : '')
}

const ref = 'import { ref } from "vue"\n'
const component = 'import { defineComponent, ref } from "vue"\n'
const standalone = '该示例面向使用 Vue 构建工具的 .vue 文件。课内编辑器使用 JavaScript 的 <script setup> 模式，这里展示完整写法。'
const blocks = demo(ref + 'const title = ref("海风书架")',
  '<h2>{{ title }}</h2>\n<label>书架名 <input v-model.trim="title"></label>', 'h2 { color: #0c997b; }')
const switchTab = component + 'const Reader = defineComponent({\n  name: "Reader",\n  setup: () => ({ page: ref(1) }),\n  template: \'<button @click="page++">读到第 {{ page }} 页</button>\'\n})\nconst About = { template: "<p>这是一本海洋图鉴。</p>" }\nconst reading = ref(true)'
const switchView = '<button @click="reading = !reading">切换页面</button>\n<component :is="reading ? Reader : About" />'
const slots = component + 'const Card = defineComponent({\n  template: \`<article>\n    <header><slot name="title">未命名</slot></header>\n    <slot>暂无简介</slot>\n  </article>\`\n})'
const card = '<Card>\n  <template #title><b>潮汐日记</b></template>\n  <p>记录海边的一年。</p>\n</Card>\n<Card />'
const list = ref + 'const books = ref([{id:1, name:"山海"}, {id:2, name:"春日"}])'
const rows = '<div v-for="book in books" :key="book.id">\n  <label>{{ book.name }} <input placeholder="写下批注"></label>\n</div>'

export const components = [
  file('template', '组件的视图结构', '在 .vue 文件最外层写一个 template，由编译器把内部标记转换成渲染代码。这里可以混用原生 HTML、已导入的组件、插值和指令。',
    '每个文件最多一个顶层 template。Vue 3 支持并列根节点。｜在模板中直接使用 script setup 的顶层变量。｜文本使用 {{ title }}，属性表达式用 :title="title"。', blocks,
    '顶层 template 定义视图，内部带 v-if 或 v-for 的 template 负责分组。原生 HTML 的 template 则保存文档片段。', '在现有两个根节点之后增加字符数统计，输入文字验证它们同步更新。'),
  file('script setup', '组合式 API 的脚本块', '编译器把这段逻辑放进组件的 setup。每个组件实例都会执行一次，顶层变量、函数和导入的组件可以直接供模板使用。',
    '一个文件最多一个 script setup，不能用 src 把它移到外部。｜在脚本中读写 ref 使用 .value，模板顶层引用通常会自动解包。｜defineProps、defineEmits 等是编译宏，无需从 vue 导入。',
    demo(ref + 'const count = ref(0)\nfunction add() {\n  count.value += 1\n}', '<button @click="add">读完 {{ count }} 章</button>'),
    '普通 let 赋值不会自动追踪界面依赖。需要影响视图的可变数据应使用响应式 API。', '增加一个清零函数和按钮，比较脚本与模板中 count 的访问方式。'),
  file('script', '普通脚本与选项式 API', '普通 script 按模块执行，可导出组件选项。适合选项式写法、具名导出或需要模块作用域的逻辑。',
    'data() 返回每个实例独立的数据。｜methods 里的普通方法可用 this 访问实例。｜可与同语言的 script setup 共存，但不要在两个区块重复声明同一组选项。',
    '<script>\nexport default {\n  data() { return { pages: 0 } },\n  methods: {\n    read() { this.pages++ }\n  }\n}\n</script>\n<template><button @click="read">{{ pages }} 页</button></template>',
    '使用箭头函数定义依赖 this 的 methods 会失去预期的组件实例。', '把这个例子改写为 script setup 和 ref，并对比两种模板写法。', standalone),
  file('style', '组件样式与作用范围', '一份 .vue 文件可有多个 style 区块。普通规则可以影响其他组件，使用组件专属类名有助于避免冲突。',
    'style scoped 通过编译后的选择器约束作用范围。｜style module 可通过 $style 访问模块类名。｜lang="scss" 等预处理语言需要构建依赖。', blocks,
    '示例编辑器将普通 CSS 放入独立预览页面。正式项目中的无作用域样式会与其他组件共同参与层叠。', '给标题增加 class="shelf-title"，把宽泛的 h2 规则换成类选择器。'),
  file('style scoped', '局部样式与穿透选择器', 'Vue 会给选择器和对应节点增加作用域标识，让规则主要匹配本组件自己的节点。',
    '子组件根节点也会受到父级 scoped 布局规则的影响。｜:deep(.title) 可深入子组件。:slotted(span) 选取插槽传入内容。｜:global(body) 可声明单条全局规则。',
    '<template><article class="card"><h2>海风</h2></article></template>\n<style scoped>\n.card h2 { color: teal; }\n.card :deep(.author) { font-weight: bold; }\n</style>',
    'scoped 不会创建 Shadow DOM。v-html 插入的内容没有同样的作用域标识。', '在相邻组件里也写一个 h2，对照普通 style 与 scoped 的影响范围。', standalone),
  file('style module', 'CSS Modules 与动态样式值', '模块样式将类名编译成局部名称，组件通过对象引用它们。CSS 中的 v-bind() 可以读取响应式表达式。',
    '没有指定模块名时模板使用 $style。｜使用 module="theme" 时改用 theme.card。｜脚本里可用 useCssModule() 读取映射。',
    '<script setup>\nimport { ref } from "vue"\nconst color = ref("teal")\n</script>\n<template><h2 :class="$style.card">读书会</h2></template>\n<style module>\n.card { color: v-bind(color); }\n</style>',
    '直接写 class="card" 引用不到编译生成的局部类名。', '把 module 改成 module="theme"，同步修改模板中的引用。', standalone),
  tag('template group', '不增加容器的分组', '在模板内部用 template 给多个兄弟节点共同添加条件、循环或具名插槽。浏览器里不会多出一层用于布局的 div。',
    'v-if 统一控制多行的创建与销毁。｜v-for 配合 template 时把 key 绑定到 template。｜v-slot 可以简写为 #名称，指定一整组内容的去处。',
    demo(ref + 'const open = ref(true)', '<button @click="open = !open">切换详情</button>\n<template v-if="open">\n  <h2>海风</h2>\n  <p>周六 9:00</p>\n</template>'),
    '分组没有真实 DOM 节点，无法靠给分组加 class、事件或 ref 实现容器效果。', '在分组内增加第三个节点，验证三个节点会一起消失，而按钮一直存在。'),
  tag('component', '动态切换组件', '当一个位置要在多个视图间切换时，component 的 is 决定要创建哪一种元素或组件。',
    ':is 可接收组件定义、已注册组件的名称或原生标签名。｜在 script setup 中直接传导入的组件对象最清晰。｜切换组件类型时旧实例通常会卸载。',
    demo(switchTab, switchView),
    '直接写 is="Reader" 传入字符串，局部变量 Reader 应用 :is="Reader" 传值。频繁切换需要保留状态时结合 KeepAlive。', '翻到第三页，切换两次。记住结果，再与 KeepAlive 示例对比。'),
  tag('slot', '内容插槽与后备内容', '在子组件里预留内容出口。父组件决定放入哪些节点，子组件决定它们出现的位置。',
    '不写 name 就是 default。name="title" 对应父级的 #title。｜起止标签之间写未提供插槽时的后备内容。｜还可以绑定数据作为插槽参数交给父级。',
    demo(slots, card), '父模板默认读取父级变量。需要子组件内部数据时要显式传出插槽参数。', '删掉第一张卡片中的 #title 模板，观察两个标题的回退行为。'),
  builtin('Transition', '单个元素的进入与离开', '为一个元素或组件添加进出场动画。点击切换会让 Vue 自动添加和移除过渡类名。',
    'name="fade" 对应 fade-enter-from、fade-enter-active、fade-enter-to 和离场的三个类。｜appear 控制首次显示。mode="out-in" 让旧内容先离开。｜可以监听 @after-enter 等钩子。',
    demo(ref + 'const open = ref(true)', '<button @click="open = !open">切换提示</button>\n<Transition name="fade" appear>\n  <p v-if="open">已加入书架</p>\n</Transition>',
      '.fade-enter-active, .fade-leave-active { transition: opacity .4s; }\n.fade-enter-from, .fade-leave-to { opacity: 0; }\n@media (prefers-reduced-motion: reduce) {\n  .fade-enter-active, .fade-leave-active { transition: none; }\n}'),
    '同一时刻只保留一个直接子元素或组件。列表动画使用 TransitionGroup。', '延长过渡时长，再将 v-if 换成 v-show，比较节点保留方式。'),
  builtin('TransitionGroup', '列表的增删与移动', '让一组带稳定标识的子节点在新增、删除或换序时分别过渡，适合书架、通知和待办列表。',
    'tag 指定列表外壳，默认不额外生成容器。｜每个直接子项必须有不同的 key。｜name-move 类负责位置移动，不使用单节点的 mode。',
    demo(list + '\nlet next = 3', '<button @click="books.unshift({ id: next, name: \'新书\' + next++ })">新增</button>\n<TransitionGroup name="row" tag="ul">\n  <li v-for="b in books" :key="b.id" @click="books = books.filter(x => x.id !== b.id)">\n    <button>移除 {{ b.name }}</button>\n  </li>\n</TransitionGroup>',
      '.row-move, .row-enter-active, .row-leave-active { transition: opacity .3s, transform .3s; }\n.row-enter-from, .row-leave-to { opacity: 0; transform: translateX(20px); }\n@media (prefers-reduced-motion: reduce) { .row-move, .row-enter-active, .row-leave-active { transition: none; } }'),
    '使用数组下标作 key 会让重排时的身份判断失准。', '在头部新增两项，再移除中间一项，观察移动的是哪些节点。'),
  builtin('KeepAlive', '缓存切换前的组件实例', '切换动态视图时先把离场实例停用并缓存。再次进入时复用它的本地状态，例如输入、阅读页数等。',
    'include 和 exclude 按组件名称筛选，可接字符串、正则或数组。｜max 限制缓存数量，超出时淘汰最近最少使用的实例。｜onActivated 和 onDeactivated 适合恢复或暂停订阅。',
    demo(switchTab, '<button @click="reading = !reading">切换页面</button>\n<KeepAlive include="Reader" :max="2">\n  <component :is="reading ? Reader : About" />\n</KeepAlive>'),
    '缓存存在于当前应用内，刷新页面或卸载 KeepAlive 仍会丢失。明确设置组件名有利于筛选。', '读到第三页，切换两次确认页数。再把 include 改成 Other，重复实验。'),
  builtin('Teleport', '把内容渲染到其他位置', '把一部分模板放到当前组件 DOM 树之外，适合容易被 overflow 或层叠上下文遮住的提示与弹窗。',
    'to 是 CSS 选择器或实际 DOM 节点，目标必须存在。｜disabled 为真时在原位渲染。｜Vue 3.5 起 defer 可推迟到同一更新周期的稍后阶段解析目标。',
    demo(ref + 'const local = ref(false)', '<button @click="local = !local">切换位置</button>\n<div>原区域\n  <Teleport to="body" :disabled="local">\n    <p style="background:#0ba58033">来自组件的通知</p>\n  </Teleport>\n</div>\n<hr><b>页面尾部</b>'),
    '改变的是实际 DOM 位置。组件的逻辑父级、注入关系与事件传递仍按组件树工作。', '点击按钮，观察提示出现在分隔线上方还是下方，并检查绑定的状态是否保留。'),
  builtin('Suspense', '异步依赖的等待界面', '协调异步 setup 或异步组件的首次呈现。默认内容准备好之前先渲染 fallback。这项 Vue 功能仍属实验性。',
    '#default 与 #fallback 各提供一个直接根节点。｜可以监听 @pending、@fallback、@resolve。｜错误要另行使用 onErrorCaptured 等方式处理。',
    demo(component + 'const Detail = defineComponent({\n  async setup() {\n    await new Promise(done => setTimeout(done, 1400))\n    return { name: "海边笔记" }\n  },\n  template: "<p>已载入《{{ name }}》</p>"\n})',
      '<Suspense>\n  <Detail />\n  <template #fallback><p>正在读取书目…</p></template>\n</Suspense>'),
    '任意事件处理器里的异步请求不会自动成为 Suspense 的等待依赖。', '点击运行重新观察加载过程，把等待改成 3000 毫秒，再比较两种状态。'),
  attr('key', '稳定标识节点身份', '让 Vue 在列表重排或分支替换时识别哪个节点属于哪条数据。编辑中的输入框尤其需要正确的身份。',
    '同一父节点下的 key 应唯一且稳定。｜常用字符串或数字主键。｜主动更换 key 会触发节点替换，可用于重置表单或重新播放过渡。',
    demo(list, '<button @click="books.reverse()">倒序</button>\n' + rows),
    '对会排序、删除或插入的列表使用下标，可能使未绑定的输入状态停留在错误的位置。', '为两本书写不同批注，点倒序。去掉 :key 后重新运行比较。'),
  attr('ref', '取得元素或组件实例', '模板引用让脚本在挂载后访问真实 DOM，适合聚焦输入框、测量尺寸或调用子组件显式公开的方法。',
    'Vue 3.5 起 useTemplateRef 的字符串与 ref 名对应。｜条件渲染后要处理空值，必要时等待 nextTick。｜script setup 子组件通过 defineExpose 明确公开接口。',
    demo('import { useTemplateRef } from "vue"\nconst field = useTemplateRef("query")\nfunction focus() { field.value?.focus() }', '<input ref="query" aria-label="搜索书名">\n<button @click="focus">聚焦搜索框</button>'),
    '挂载前引用可能为空，v-if 移除元素后也可能再次变为空。响应式状态优先用数据绑定。', '点击按钮让输入框获得焦点，再把 ref 改为其他名字观察变化。'),
  attr('is', '确定渲染类型', '让同一段内容按条件成为不同的 HTML 元素或 Vue 组件。常与特殊元素 component 配合。',
    '静态 is="h2" 选择标签名。｜动态 :is 计算结果可以是组件对象或字符串。｜直接在浏览器 DOM 模板中使用表格组件时，可写 <tr is="vue:book-row"> 避免提前解析的问题。',
    demo(ref + 'const title = ref(true)', '<button @click="title = !title">切换语义</button>\n<component :is="title ? \'h2\' : \'p\'">海边笔记</component>'),
    '普通原生元素上的 is 还涉及浏览器自定义元素语义。在单文件组件中切换标签优先用 component。', '加入第三种标签 strong，观察输出元素的语义和排版变化。'),
  custom('BookCard', '自定义组件与 Props', '大写开头的 BookCard 是示例组件名。使用 script setup 时，导入或在顶层定义的组件可直接写进模板，多个标签可复用一份实现。',
    '父级用属性传值，子级用 props 或 defineProps 声明。｜title="..." 是静态字符串，:pages="12" 传入数字。｜单向数据流下，子组件请求父级改变数据。',
    demo(component + 'const BookCard = defineComponent({\n  props: { title: String, pages: Number },\n  template: "<p>{{ title }} · {{ pages + 1 }} 页</p>"\n})',
      '<BookCard title="潮汐" :pages="9" />\n<BookCard title="山海" :pages="19" />'),
    '这里 pages 参与加法。去掉冒号可能把数字变成字符串，得到拼接结果。示例为演示类型，页面显示传入数值加一。', '去掉第一个 :pages 的冒号，比较结果 10 和 91，解释为什么。'),
  custom('ReadButton', '组件事件与父子通信', '让子组件把发生的动作和数据传给父组件。实际状态由父级持有，可以让多个子组件共同更新。',
    '子组件用 emits 或 defineEmits 声明事件。｜父组件通过 @read 监听，$event 是第一个参数。｜自定义事件不会像原生点击那样沿组件树自动冒泡。',
    demo(component + 'const pages = ref(0)\nconst ReadButton = defineComponent({\n  emits: ["read"],\n  template: \`<button @click="$emit(\'read\', 2)">读两页</button>\`\n})',
      '<ReadButton @read="pages += $event" />\n<p>已读 {{ pages }} 页</p>'),
    '想让祖父组件知道事件，需要中间组件转发、共享状态或其他明确的通信方式。', '把子组件发出的数字改为 5，观察父级累计结果。'),
  custom('BookField', '组件上的 v-model', '让自定义输入组件具有和原生输入一样的双向绑定体验。父级状态变化时子级更新，子级输入时发送更新事件。',
    '默认约定是 modelValue 属性和 update:modelValue 事件。｜v-model:title 对应 title 与 update:title。｜Vue 3.4 起，独立子组件可以在 script setup 用 defineModel() 简化这组声明。',
    demo(component + 'const title = ref("春天")\nconst BookField = defineComponent({\n  props: { modelValue: String },\n  emits: ["update:modelValue"],\n  template: \`<input aria-label="书名" :value="modelValue"\n    @input="$emit(\'update:modelValue\', $event.target.value)">\`\n})', '<BookField v-model="title" />\n<p>预览 · {{ title }}</p>'),
    '直接修改 props 会破坏父子之间的约定。要使父级收到变化，应发送匹配的更新事件。', '加一个父级按钮，把 title 恢复为“春天”，验证输入框也会更新。'),
]

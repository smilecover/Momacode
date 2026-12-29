import { group } from './entry'
import { demo } from './vue-components'

const html = group('html', '基础与迁移')
const vue = group('vue3', '绑定与事件')
const router = group('vue3', 'Vue Router 扩展')
const routerNote = 'RouterLink 和 RouterView 由 Vue Router 提供。请在安装了 vue-router 的 Vue 3 项目中使用。按文件标记将示例分别放进 main.js 和 App.vue，课内预览只内置 Vue。'
const setup = '// main.js\nimport { createApp } from "vue"\nimport { createRouter, createWebHashHistory } from "vue-router"\nimport App from "./App.vue"\n\nconst router = createRouter({\n  history: createWebHashHistory(),\n  routes: [\n    { path: "/", component: { render: () => "首页" } },\n    { path: "/books/:id", name: "book",\n      component: { render: () => "图书详情" } }\n  ]\n})\ncreateApp(App).use(router).mount("#app")\n\n<!-- App.vue -->\n'

export const htmlPatterns = [
  html('popover', '原生浮层与触发按钮', '把简短补充说明放到页面顶层显示，适合帮助卡片、操作提示等非模态内容。支持 Popover API 的浏览器不需要另写开关脚本。',
    '在浮层元素上声明 popover，给它一个唯一 id。｜button 的 popovertarget 填目标 id，不带 #。popovertargetaction 可取 toggle、show 或 hide。｜默认 auto 模式可通过外部点击或 Esc 关闭，manual 模式应提供明确关闭入口。',
    '<button type="button" popovertarget="tip">借阅说明</button>\n<div id="tip" popover>\n  <p>每次可借两本书。</p>\n  <button type="button" popovertarget="tip" popovertargetaction="hide">知道了</button>\n</div>',
    '浮层不会像 showModal() 打开的 dialog 一样让背景不可交互。必须先做出选择才能继续的场景可考虑模态对话框。', '打开说明后点击空白处。再将 popover 改为 popover="manual"，观察关闭方式。'),
  html('aria', '可访问名称与补充描述', '先选择正确的原生元素，再给只有图标的按钮命名，或为输入框关联可见提示，让屏幕阅读器能读出操作和约束。',
    'aria-label 在没有合适可见文字时直接提供名称。｜aria-labelledby 通过一个或多个 id 引用已有文字。｜aria-describedby 关联补充信息，不能替代名称。｜纯装饰内容可用 aria-hidden="true" 隐藏其辅助语义。',
    '<label for="code">借阅码</label>\n<input id="code" aria-describedby="hint" maxlength="6">\n<p id="hint">请填写卡片上的六位编号。</p>\n<button aria-label="收藏这本书"><span aria-hidden="true">☆</span></button>',
    '不要给可聚焦控件或包含可聚焦控件的祖先加 aria-hidden="true"。已有可见文字时，尽量让它与可访问名称一致。', '把星号换成可见的“收藏这本书”，删除多余的 aria-label。对比两种命名方式。'),
  html('tabindex', '键盘焦点与跳转', '让键盘使用者按照合理顺序访问功能。链接和按钮通常已有自然的 Tab 顺序，无需重复添加属性。',
    'tabindex="0" 把元素放入自然焦点顺序。｜tabindex="-1" 允许程序或锚点移动焦点，又不额外增加一个 Tab 停靠点。｜给焦点提供清晰的可见边框。',
    '<a href="#main">跳至正文</a>\n<p><button type="button">导航按钮</button></p>\n<main id="main" tabindex="-1">\n  <h2>今日书单</h2>\n  <button type="button">开始阅读</button>\n</main>',
    '正数会改变全局顺序，页面维护起来很困难。仅给 div 加 tabindex 并不会自动实现按钮的键盘操作。', '点跳转链接后按 Tab，再把 -1 改成 0，观察顺序。'),
  html('data-attributes', '自定义数据与筛选', '使用 data-* 把与某个元素有关的少量额外信息保留在 DOM 上。CSS 可以根据属性选择元素，脚本也可以通过 dataset 读取。',
    'data-book-id 在脚本中对应 dataset.bookId，值为字符串。｜[data-status="free"] 只匹配指定状态。｜修改属性后，依赖该选择器的样式也会更新。',
    '<style>\n  [data-status="free"] { color: #069573; }\n</style>\n<ul>\n  <li data-book-id="42" data-status="free">海风 · 可借</li>\n  <li data-book-id="43" data-status="out">山谷 · 借出</li>\n</ul>',
    'HTML 属性对浏览页面的人可见，不应放凭据或隐私信息。状态文字要能独立传达含义。', '将第二本书状态改为 free 并同步更新可见文案，检查样式规则。'),
]

export const vuePatterns = [
  vue('v-focus', '自定义指令与挂载时机', '当多处都需要直接操作真实 DOM 时，可以把行为封装成自定义指令。示例里的 v-focus 是自己定义的局部指令。',
    '在 script setup 声明 vFocus，模板中就可以写 v-focus。｜mounted 接收已经挂载的元素，binding.value 取得绑定值。｜若手动绑定外部事件，还应在 unmounted 清理。', demo(
      'import { ref } from "vue"\nconst show = ref(false)\nconst vFocus = {\n  mounted(el, binding) {\n    if (binding.value) el.focus()\n  }\n}',
      '<button @click="show = !show">切换搜索</button>\n<input v-if="show" v-focus="true" aria-label="检索" placeholder="直接开始输入">'),
    'mounted 只在本次挂载执行。v-show 切换显示不会反复触发挂载钩子。', '点按钮显示输入框，直接打字。将绑定值换成 false，再测试焦点。'),
  vue('v-bind object', '一次绑定多个属性', '把同一组配置应用到多个标签时，可以用无参数的 v-bind 展开对象。适合表单控件复用占位符、限制和禁用状态。',
    '对象的键对应属性名。｜普通同名属性以模板中的先后顺序决定覆盖结果，class 和 style 会合并。｜动态参数语法 :[key] 可只更新某一个名称。',
    demo('import { reactive } from "vue"\nconst options = reactive({\n  placeholder: "书名", maxlength: 6, disabled: false\n})',
      '<input aria-label="书名" v-bind="options">\n<input aria-label="作者" v-bind="options" placeholder="作者">\n<button @click="options.disabled = !options.disabled">切换两项</button>'),
    '不要把不受信任的任意对象原样展开到 DOM。先筛选允许的属性，特别是链接和可执行行为。', '交换第二个输入框里 placeholder 与 v-bind 的书写顺序，观察谁覆盖谁。'),
  router('RouterLink', '路由链接与动态参数', '在已注册 Vue Router 的应用中声明站内导航。通常会生成一个真实的 a，同时交给路由管理历史记录和组件切换。',
    'to 接收路径字符串，:to 可传含 name、params 和 query 的对象。｜replace 替换当前历史项。active-class 与 exact-active-class 控制激活状态样式。｜需要自定义导航时可用 custom 与作用域插槽提供的 href、navigate。',
    setup + '<template>\n  <RouterLink to="/">首页</RouterLink>\n  <RouterLink :to="{ name: \'book\', params: { id: 42 }, query: { from: \'shelf\' } }">\n    查看第 42 本书\n  </RouterLink>\n  <RouterView />\n</template>',
    '同时提供 path 和 params 时，params 会被忽略。动态路径优先使用命名路由，站外地址用普通 a。', '修改 id 并观察地址中的路径段。再增加 replace，测试浏览器后退时的差异。', routerNote),
  router('RouterView', '路由出口与内容缓存', '让匹配当前地址的路由组件在这里出现。根出口展示顶层页面，子页面可以继续声明出口承载嵌套路由。',
    '默认出口对应 default。设置 name 可以显示路由配置里的同名 components 项。｜v-slot="{ Component, route }" 提供待渲染组件和路由信息。｜希望缓存页面实例时把 KeepAlive 放在作用域插槽内。',
    setup + '<template>\n  <RouterLink to="/">首页</RouterLink>\n  <RouterLink to="/books/42">图书</RouterLink>\n  <RouterView v-slot="{ Component, route }">\n    <KeepAlive :max="3">\n      <component :is="Component" :key="route.path" />\n    </KeepAlive>\n  </RouterView>\n</template>',
    '用完整地址作 key 会让参数和查询串的改变创建更多实例。根据页面是否应复用决定 key 的范围。', '增加第二条图书链接，比较两个 id 是否共用相同的缓存键。', routerNote),
]

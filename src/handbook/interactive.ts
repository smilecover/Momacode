import { group } from './entry'

const element = group('html', '交互与脚本')
const basics = group('html', '基础与迁移')
const disclosure = '<details name="faq" open>\n  <summary>几点入场？</summary>\n  <p>八点半开放签到。</p>\n</details>\n<details name="faq">\n  <summary>需要带什么？</summary>\n  <p>带上借阅卡。</p>\n</details>'
const custom = '<template id="card">\n  <article><slot name="title">未命名</slot><slot></slot></article>\n</template>\n<book-card><b slot="title">山海</b><p>旅行随笔</p></book-card>\n<script>\n  customElements.define("book-card", class extends HTMLElement {\n    constructor() {\n      super()\n      const tree = this.attachShadow({ mode: "open" })\n      const card = document.querySelector("#card")\n      tree.append(card.content.cloneNode(true))\n    }\n  })\n</script>'
const standalone = '需要运行原生脚本。将完整示例保存为独立的 .html 文件，用浏览器打开。应用内的 HTML 预览禁用自定义脚本。'

export const interactive = [
  element('details', '原生折叠区域', '让读者按需展开补充信息。适合问答、提示和步骤说明，无需编写开关脚本。',
    '第一个元素用 summary 作为可见标题。｜open 存在时默认展开，省略时折叠。｜支持 name 分组的浏览器会让同名项互斥展开。', disclosure,
    'open="false" 依然包含 open。把必读的错误信息藏在折叠面板内会增加发现难度。', '展开第二项，再去掉两处 name，比较两次操作能否同时展开。'),
  element('summary', '折叠区的开关标题', '为父级 details 提供可读的摘要与可操作入口。鼠标点击和键盘操作都可以切换展开状态。',
    '写作 details 的第一个子元素。｜让文字在折叠状态下也能说明里面是什么。｜额外操作按钮最好放到展开后的正文。', disclosure,
    '单独使用 summary 不会创建折叠区域。避免又在标题中放一套竞争点击行为的控件。', '用 Tab 定位标题，按空格或回车尝试展开，再给标题加简短提示。'),
  element('dialog', '原生对话框', '表示一个需要用户处理的独立对话。脚本调用 showModal() 时页面其他区域暂时不可操作，show() 打开非模态对话框。',
    'open 属性直接显示非模态对话框。｜aria-labelledby 可引用可见标题。｜模态框可由 Esc、close() 或内部 method="dialog" 表单关闭。',
    '<button id="open">移除收藏</button>\n<dialog aria-labelledby="ask">\n  <h2 id="ask">确认移除这本书？</h2>\n  <form method="dialog">\n    <button value="cancel" autofocus>取消</button>\n    <button value="remove">确认</button>\n  </form>\n</dialog>\n<script>\n  const box = document.querySelector("dialog")\n  document.querySelector("#open").onclick = () => box.showModal()\n  box.onclose = () => console.log(box.returnValue)\n</script>',
    '直接切换 open 无法获得完整模态行为。为键盘用户保留明确的关闭按钮，并检查关闭后的焦点。', '分别点击取消和确认，在控制台比较 returnValue。再将 showModal 改成 show。', standalone),
  element('script', '嵌入或加载脚本', '把行为交给 JavaScript。普通同步外部脚本可能阻塞解析，加载时机决定脚本能否找到页面元素。',
    'src 加载外部文件。普通外部脚本用 defer 可在解析完成后按文档顺序执行。｜async 适合相互独立的脚本，下载好即可执行。｜type="module" 默认延后执行，支持 import。',
    '<button id="counter">读了 0 页</button>\n<script type="module">\n  const button = document.querySelector("#counter")\n  let pages = 0\n  button.addEventListener("click", () => {\n    button.textContent = "读了 " + (++pages) + " 页"\n  })\n</script>',
    '带 src 的脚本不要同时放内联程序。HTML 中 script 需要明确写结束标签。', '让每次点击增加两页，并在控制台打印新的数值。', standalone),
  element('noscript', '脚本关闭时的后备内容', '浏览器禁用脚本时，为依赖脚本的交互提供文字入口或替代路径，让用户了解可用操作。',
    '放在 body 里可以提供说明或链接。｜放在 head 里时只能使用受限的元数据内容。', '<p>读者服务</p>\n<noscript>\n  <a href="/help.html">使用无脚本帮助页</a>\n</noscript>',
    '某个脚本网络加载失败、抛异常或被策略阻止，不代表浏览器禁用了脚本。', '在独立页面中禁用 JavaScript 并重新加载，比较链接是否出现。', '应用本身依赖脚本运行。请用独立页面切换浏览器的 JavaScript 设置观察。'),
  element('template', '惰性的 HTML 内容片段', '存放一份可以反复复制的结构。普通 template 的内容解析到独立的文档片段中，默认不会显示在页面上。',
    '通过 id 找到 template，再从 content 访问片段。｜cloneNode(true) 深复制所有子节点。｜插入多份内容时注意内部 id 不要重复。',
    '<template id="row"><li></li></template>\n<ul id="books"></ul>\n<script>\n  const row = document.querySelector("#row")\n  for (const name of ["山海", "星河"]) {\n    const copy = row.content.cloneNode(true)\n    copy.querySelector("li").textContent = name\n    document.querySelector("#books").append(copy)\n  }\n</script>',
    '直接移动 content 会把原片段里的子节点移走，下次可能得到空内容。Vue 模板中的 template 另有编译语义。', '新增第三本书，再对比不调用 cloneNode 的行为。', standalone),
  element('slot', '原生 Web 组件插槽', '在 Shadow DOM 中预留内容位置。组件使用者提供的子节点会按名称分配到对应位置。',
    'slot 元素的 name 对应宿主子节点的 slot 属性。｜无名插槽接收默认内容。｜没有分配节点时显示 slot 自身包含的后备内容。', custom,
    '原生 slot 依赖影子树。Vue 的插槽由组件渲染系统处理，两种写法不能直接互换。', '删除 slot="title" 所在的 b，查看后备标题是否出现。', standalone),
  element('book-card', '自定义元素示例', '使用 Custom Elements 注册自己的 HTML 元素。示例将标题和简介封装成可反复放置的图书卡片。',
    '自定义元素名使用小写并包含连字符。｜继承 HTMLElement 时构造函数中先调用 super()。｜customElements.define 为当前页面注册名称，重复注册同名元素会报错。', custom,
    'book-card 是本例自定义的名称，需要先实现和注册。单写标签不会自动获得卡片行为。', '放置第二个 book-card，给两个实例传入不同标题。', standalone),
  basics('!doctype html', '文档声明与解析模式', '让浏览器按 HTML 标准模式解释页面，避免进入兼容旧网页的怪异模式。它是声明，不能作为普通元素嵌套。',
    '放在文档最前面，接着写 html 根元素。｜不用结束标签。｜现代写法无需外部文档类型定义。',
    '<!doctype html>\n<html lang="zh-CN">\n<head><meta charset="utf-8"><title>标准模式</title></head>\n<body><p>一份完整文档</p></body>\n</html>',
    '把声明写在 body 里不能切换已经确定的解析模式。预览为了稳定会自动补充声明。', '在独立页面的控制台查看 document.compatMode，标准模式通常显示 CSS1Compat。'),
  basics('global', '全局属性与布尔值', '贯穿多种元素的通用属性，用于定位、样式、语言、可访问性和自定义数据。',
    'id 在文档内唯一，class 可用空格分隔多个类。data-book-id 可通过 dataset.bookId 读取。｜lang 标语言，dir 标方向，title 提供补充提示。｜hidden 隐藏内容，inert 让一个区域及其后代暂不可交互。tabindex="0" 参与自然键盘顺序，-1 支持程序聚焦。｜原生布尔属性看是否存在。aria-expanded 等 ARIA 状态则显式写 "true" 或 "false"。',
    '<article id="entry" class="book new" data-book-id="42">\n  <h2 lang="en">The Sea</h2>\n  <button type="button" disabled>暂不可借</button>\n  <p hidden>内部备注</p>\n</article>',
    'ARIA 提供语义，不能让 div 自动具备按钮的键盘和提交行为。避免给原生控件重复或矛盾的角色。', '分别删除 disabled 和 hidden，观察可见性与可操作性各有什么变化。'),
  basics('legacy', '旧标签迁移', '阅读旧代码时，先理解它要呈现的内容和行为，再选择现代元素或 CSS。下列旧名称仅供识别。',
    'font、basefont、center、big 和 tt 的外观改用 CSS 的字体、字号与对齐。｜strike 按意图换成 s 或 del，acronym 换成 abbr，dir 列表换成 ul。｜frame、frameset 和 noframes 的页面布局改用 CSS，确实需要独立页面时再考虑 iframe。｜marquee、blink 避免使用。旧 applet 与插件内容应迁移到受支持的 Web 功能。',
    '<div style="text-align:center">\n  <p style="color:#188572;font-size:1.25rem">欢迎来读书</p>\n  <p>活动改到 <s>周六</s> 周日。</p>\n</div>',
    '某些旧标签能被浏览器识别是为了兼容已有页面，不表示适合新项目。', '把内联样式移到 style 块，让两个段落共享居中规则。'),
]

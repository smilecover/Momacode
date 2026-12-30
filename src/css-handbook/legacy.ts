import { box, facts, flex, flexItem, grid, input, media, paragraph, scroll, table, target, teach, text, topics } from './model'
import './motion'
import './paint'
import './special'
import './type'

const old = '旧版语法'
const moz = 'Mozilla 扩展'
const ms = '微软旧版扩展'
const webkit = 'WebKit 扩展'
teach(old, flex, `
box-align 早期交叉轴对齐 center|用于旧 box 布局。新代码用 display: flex 和 align-items。
box-direction 早期排列方向 reverse|反向排列旧盒项目，现代布局用 flex-direction: row-reverse 或 column-reverse。
box-lines 早期多行布局 multiple|允许旧版弹性盒换行，现代替代是 flex-wrap: wrap。
box-orient 早期主轴 vertical|设为垂直布局。现代 Flex 用 column，旧版多行截断仍可能用前缀形式。
box-pack 早期主轴对齐 justify|在旧弹性盒中分配间隙，现代布局对照 justify-content: space-between。`,flex.style.replace('display: flex','display: -webkit-box; display: box'))
teach(old, flexItem, `
box-flex 早期弹性因子 1|旧盒子伸展比例，现代布局可分别用 flex-grow 与 flex-shrink。
box-flex-group 早期弹性组 2|按组分配多余空间，现代 Flex 需要重新设计各项基础尺寸与权重。
box-ordinal-group 早期排列分组 2|改变旧盒项目视觉顺序。迁移到 order 时留意默认起始值不同。`,flexItem.style.replace('display: flex','display: -webkit-box; display: box'))
teach(old,scroll,'scroll-snap-destination 旧吸附目的点 50% 50%|定义滚动容器里的吸附位置。现在使用 scroll-padding 和子项的 scroll-snap-align。')
teach(old,target,'scroll-snap-coordinate 旧吸附坐标 50% 50%|指定子项的吸附点，现代写法对照 scroll-snap-align: center。')
for (const axis of ['x','y']) {
  const label = axis === 'x' ? '水平' : '垂直'
  teach(old,scroll,'scroll-snap-points-' + axis + ' ' + label + '吸附点 repeat(100%)|旧版按固定间隔停靠。现代布局可将每一屏设为吸附项。')
  teach(old,scroll,'scroll-snap-type-' + axis + ' ' + label + '吸附策略 mandatory|用 scroll-snap-type: ' + axis + ' mandatory 替代单轴旧写法。')
  teach(ms,scroll,'-ms-scroll-snap-points-' + axis + ' ' + label + '停靠序列 snapInterval(0px, 100%)|由起始偏移和间隔生成停靠点，现用每项的 scroll-snap-align。')
  teach(ms,scroll,'-ms-scroll-snap-' + axis + ' ' + label + '停靠简写 mandatory snapInterval(0px, 100%)|组合吸附强度和重复间隔，现代布局用 scroll-snap-type 和子项对齐。')
  for (const edge of ['max','min']) teach(ms,scroll,'-ms-scroll-limit-' + axis + '-' + edge + ' ' + label + (edge==='min'?'最小滚动量 0px':'最大滚动量 180px') + '|限制旧触摸滚动区可到达的边界。实际可用范围还取决于内容尺寸。')
}
teach(moz,box,`
-moz-binding 旧组件绑定 none|识别已移除的 XBL 绑定写法。新组件请使用自定义元素或 Vue。
-moz-context-properties 上下文画笔传递 fill, stroke|向支持上下文画笔的 SVG 图片传递指定绘制属性。
-moz-float-edge 浮动参考边 margin-box|调整盒子与浮动元素相遇时计算的边缘。
-moz-stack-sizing 旧堆叠尺寸 ignore|用于旧 XUL 堆叠组件，普通页面可用 Grid 叠放。
-moz-window-dragging 窗口拖动 drag|用于特定桌面宿主的标题栏。普通页面不能靠它移动系统窗口。
-moz-window-shadow 宿主窗口阴影 none|属于旧宿主界面的窗口外观。普通网页卡片改用 box-shadow。`)
teach(moz,media,'-moz-force-broken-image-icon 损坏图片图标 1|旧引擎在加载失败时请求显示损坏图标。始终提供合适的 alt。')
teach(moz,input,`
-moz-orient 控件方向 vertical|早期用于进度与仪表类控件，现代控件可先试 writing-mode。
-moz-user-focus 焦点行为 normal|旧界面的焦点策略，现代 HTML 使用自然焦点与 tabindex。
-moz-user-input 控件输入策略 none|旧版阻止交互的方式，表单改用 disabled 或 readonly。`)
teach(moz,text,'-moz-text-blink 旧闪烁设置 none|识别早期闪烁装饰。保持静态文本，避免闪烁干扰阅读。')
for(const [side,label] of Object.entries({top:'上',bottom:'下',left:'左',right:'右'}))
  teach(moz,box,'-moz-border-' + side + '-colors ' + label + '边多重色 teal orange|为' + label + '边逐层指定颜色。现代网页可用渐变边框。','article { border: 6px solid teal; @demo}')
for(const [side,label] of Object.entries({'':'整体','-topleft':'左上','-topright':'右上','-bottomleft':'左下','-bottomright':'右下'}))
  teach(moz,box,'-moz-outline-radius' + side + ' ' + label + '轮廓圆角 8px|调整旧轮廓的' + label + '弧度。普通边框可使用 border-radius。','article { outline: 3px solid; @demo}')
teach(ms,scroll,`
-ms-content-zoom-chaining 缩放传递 chained|达到边界后允许将缩放交给外层。
-ms-content-zoom-limit 缩放上下限 100% 300%|按最小、最大顺序给出旧内容缩放范围。
-ms-content-zoom-limit-max 最大缩放比例 300%|控制放大上限。现代网页应允许用户按需放大。
-ms-content-zoom-limit-min 最小缩放比例 100%|控制缩小下限，旧版触摸缩放引擎使用。
-ms-content-zoom-snap 缩放停靠简写 mandatory snapInterval(100%, 50%)|同时给出强度和缩放间隔。
-ms-content-zoom-snap-points 缩放停靠点 snapList(100%, 200%)|列出可停留的两档比例。
-ms-content-zoom-snap-type 缩放吸附方式 proximity|接近给定比例时才吸附。
-ms-content-zooming 内容缩放开关 zoom|允许旧触摸容器响应缩放。
-ms-overflow-style 滚动条外观 -ms-autohiding-scrollbar|只在交互中显示传统滚动条，现代平台常由系统决定。
-ms-scroll-chaining 滚动传递 none|限制滚动到边界后继续传给祖先。现代写法参见 overscroll-behavior。
-ms-scroll-limit 可滚动边界 0px 0px 160px 200px|顺序为最小横滚、最小纵滚、最大横滚、最大纵滚。
-ms-scroll-rails 轴向约束 railed|让触摸滚动偏向单轴移动。
-ms-scroll-snap-type 停靠强度 proximity|旧吸附模型使用。现代版本要补充轴，例如 y proximity。
-ms-scroll-translation 滚轮方向转换 vertical-to-horizontal|把垂直输入转为横向滚动，适用于旧横排内容。`)
for(const [part,title] of Object.entries({'3dlight':'立体亮边',arrow:'箭头',base:'基色',darkshadow:'深阴影',face:'表面',highlight:'高光',shadow:'阴影',track:'轨道'}))
  teach(ms,scroll,'-ms-scrollbar-' + part + '-color 滚动条' + title + ' #3874dd|调整旧版滚动条的' + title + '颜色。新实现可通过 scrollbar-color 分开指定滑块和轨道。')
teach(ms,text,`
-ms-accelerator 快捷键提示 true|早期用于标记键盘助记字符，真实键盘操作仍需应用支持。
-ms-block-progression 块流方向 rl|旧式从右向左堆叠，现代排版对照 writing-mode: vertical-rl。
-ms-touch-select 触摸选择手柄 grippers|控制旧版选择文本时的拖动手柄。
-ms-text-autospace 东亚自动间距 ideograph-alpha|在汉字和字母之间增加间隔。新项目参见 text-autospace。
-ms-hyphenate-limit-lines 断词连续行数 2|限制连续以断词结束的行，参考无前缀写法。`)
teach(ms,box,`
-ms-high-contrast-adjust 高对比配色切换 auto|允许系统调整颜色。现在用 forced-color-adjust。
-ms-wrap-margin 排斥边距 12px|在排斥区四周留白，浮动形状可试 shape-margin。
-ms-filter 旧滤镜字符串 "alpha(opacity=60)"|为阅读旧样式保留。透明度可改为 opacity: 0.6。`)
teach(ms,input,'-ms-ime-align 输入候选窗位置 after|旧系统输入法候选窗口的位置偏好，现代页面由平台控制。')
teach(ms,grid,`
-ms-grid-columns 旧网格列 1fr 2fr|旧 grid 使用显式放置。迁移为 grid-template-columns 后再检查自动放置。
-ms-grid-rows 旧网格行 60px 1fr|分配固定首行与弹性第二行，现代写法为 grid-template-rows。`,grid.style.replace('display: grid','display: -ms-grid'))
teach(webkit,paragraph,'-webkit-line-clamp 多行省略兼容写法 2|保留两行。需要旧式弹性盒、纵向排列及溢出裁切。删掉其中一个条件观察效果。','p { width: 10em; display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; @demo}')
teach(webkit,text,`
-webkit-text-fill-color 字形填充色 teal|独立于 color 设置笔画内部颜色，设为 currentColor 恢复跟随。
-webkit-text-stroke 文字描边 1px #ea580c|同时设置字形轮廓的宽度和颜色。搭配大号粗体观察。
-webkit-text-stroke-color 文字描边颜色 #db2777|需要非零描边宽度，改变颜色不改变字形大小。
-webkit-text-stroke-width 文字描边宽度 2px|增加字形轮廓宽度，过粗会吞掉字腔。
-webkit-text-zoom 文本缩放策略 normal|旧 WebKit 的文字缩放行为，遵循设备偏好。
-webkit-text-combine 竖排合字 horizontal|旧竖排的横向组合方式，现代替代为 text-combine-upright。
-webkit-text-decorations-in-effect 生效中的文字装饰 underline|早期内部使用的装饰状态，页面作者使用 text-decoration。
-webkit-hyphenate-limit-after 断点后字数 3|限制英语单词断开后保留的最少字符数。
-webkit-hyphenate-limit-before 断点前字数 3|限制断开前的最少字符数，现代写法参考 hyphenate-limit-chars。
-webkit-line-align 行内对齐 edges|旧排版行对齐控制，普通段落用 text-align。
-webkit-line-box-contain 行盒参与项 block inline font|限定哪些度量影响行盒，现代常用 line-height。
-webkit-locale 文字区域设置 "zh-CN"|旧本地化排版提示，应在 HTML 中声明 lang。
-webkit-nbsp-mode 不换行空格处理 space|控制旧实现如何处理不换行空格，换行规则优先使用 white-space。
-webkit-rtl-ordering 双向字符顺序 logical|按逻辑顺序解释文本。语义优先用 dir 和 bdi。`,'p { font-size: 24px; -webkit-text-stroke: 1px #4382d9; @demo}')
teach(webkit, box, `
-webkit-app-region 应用拖动区 drag|部分桌面容器识别此属性，普通网页不会因此获得拖动宿主的能力。
-webkit-box-reflect 盒子倒影 below 4px|在盒子下方建立镜像，额外留空避免和后续内容重叠。
-webkit-cursor-visibility 光标可见性 auto|旧鼠标指针控制，常见外观改用 cursor。
-webkit-tap-highlight-color 触摸高亮 #2563eb44|控制点按时的覆盖色，保留明确的交互反馈。
-webkit-touch-callout 长按菜单 default|让支持的移动端保留长按操作菜单。
-webkit-user-drag 拖动行为 none|用于可拖动图像或链接。可对照 HTML draggable 属性。
-webkit-mask-attachment 蒙版附着 scroll|控制蒙版随容器或视口滚动的方式。
-webkit-mask-source-type 蒙版来源通道 alpha|按透明度解释蒙版，现代实现参见 mask-mode。`)
teach(webkit,input,'-webkit-text-security 旧文本遮挡 disc|仅改变字形显示。密码字段必须使用 type=password，这里只做样式演示。')
teach(webkit,scroll,'-webkit-overflow-scrolling 惯性滚动 touch|旧版 iOS 的触摸滚动优化。现代布局先用 overflow: auto。')
teach(webkit,paragraph,`
-webkit-column-axis 多栏轴向 horizontal|旧引擎控制分栏的物理轴。
-webkit-column-progression 分栏推进方向 reverse|倒转旧多栏布局的推进方向。
-webkit-column-break-before 栏前换栏 always|在目标之前另起一栏。新写法为 break-before: column。
-webkit-column-break-after 栏后换栏 always|在目标之后另起一栏。新写法为 break-after: column。
-webkit-column-break-inside 栏内避免断开 avoid|保持整块内容，现代语法为 break-inside: avoid。`,'body { columns: 2; }\np {@demo}')
for(const [axis,label] of [['x','水平'],['y','垂直'],['z','深度']]) {
  teach(webkit,box,'-webkit-transform-origin-' + axis + ' ' + label + '变换原点 12px|改变' + label + '方向的旋转参考点，现代写法合并到 transform-origin。')
  if(axis==='z') continue
  teach(webkit,box,'-webkit-perspective-origin-' + axis + ' ' + label + '透视原点 30%|调整透视消失点的' + label + '坐标，现用 perspective-origin。')
  teach(webkit,box,'-webkit-mask-position-' + axis + ' ' + label + '蒙版位置 30%|移动已有蒙版的' + label + '起点。可使用 mask-position 两个值。')
  teach(webkit,box,'-webkit-mask-repeat-' + axis + ' ' + label + '蒙版平铺 no-repeat|在' + label + '方向关闭重复。可改用 mask-repeat。')
  teach(webkit,table,'-webkit-border-' + (axis==='x'?'horizontal':'vertical') + '-spacing ' + label + '单元格距离 8px|只控制' + label + '边距。标准 border-spacing 先水平再垂直。')
}
// Reuse the standard lesson for historical spellings with the same semantics.
for (const [name,meta] of Object.entries(facts)) {
  if (topics.has(name)) continue
  const standard = meta.alias ?? (name === 'color-adjust' ? 'print-color-adjust' : name.replace(/^-(webkit|moz|ms)-/,'')
    .replace(/^border-before/,'border-block-start').replace(/^border-after/,'border-block-end')
    .replace(/^border-start/,'border-inline-start').replace(/^border-end/,'border-inline-end')
    .replace('logical-height','block-size').replace('logical-width','inline-size'))
  const base = topics.get(standard)
  if (!base) continue
  const category = name.startsWith('-webkit-') ? webkit : name.startsWith('-moz-') ? moz : name.startsWith('-ms-') ? ms : old
  const value = name === '-webkit-mask-composite' ? 'xor' : name === '-ms-user-select' ? 'text' : base.value
  topics.set(name,{ ...base, name, value, category, note: '旧写法可与 ' + standard + ' 对照。' + base.note })
  meta.alias = standard
  meta.applies ??= facts[standard].applies
}

import { box, containers, input, paint, paragraph, scene, scroll, target, teach, text, textTags } from './model'
const ui = '表单与交互'
teach(ui, scene('input progress','最常用于 type 为 checkbox、radio、range 的 input 和 progress。浏览器决定哪些原生部件采用强调色。','保留原生外观才能看到着色效果。appearance: none 可能移除这些部件。','<label><input type="checkbox" checked> 订阅</label><br>\n<input type="range" aria-label="音量"><br>\n<progress value="7" max="10"></progress>','input, progress {@demo}'),
  'accent-color 原生控件强调色 #e74065|点选复选框并拖动滑块，改成 auto 比较系统主题色。')
teach(ui, { ...input, markup:'<select aria-label="书架"><option>海上日出</option><option>冬季</option></select>' }, 'appearance 系统控件外观 none|关闭原生装饰后要自行提供下拉提示、边框、焦点与选中状态。试用 auto 恢复。','select { padding: 8px; border: 2px solid #3875ed; border-radius: 8px; @demo}')
const editable = scene('input textarea div p span','用于允许编辑或能显示插入点的内容。普通元素可设置 contenteditable。','先点进预览里的输入框。光标外观也可能受系统的辅助功能设置控制。',input.markup,input.style)
teach(ui, editable, `
caret 插入光标简写 #dc2626 block|设置颜色、形状和闪烁方式。部分环境只支持 caret-color。
caret-animation 插入光标动画 manual|交由作者控制光标闪烁。auto 恢复系统的默认行为。
caret-color 插入光标颜色 #dc2626|光标颜色与输入文字颜色相互独立，改为 auto 比较。
caret-shape 插入光标形状 block|在块状、bar 细线和 underscore 下划线之间切换。
user-modify 编辑权限 read-only|旧版控制内容能否被编辑的属性。表单请用 readonly，普通文本用 contenteditable。`)
teach(ui,input, `
field-sizing 控件内容自适应 content|输入更多文字比较宽度。用 min-width 防止空输入框过窄，max-width 避免撑破父级。
ime-mode 旧输入法模式 auto|早期用于指定输入法状态。移动键盘偏好改用 inputmode，保留用户自行切换的能力。`)
teach(ui,{...input,tags:['input'],markup:'<label>演示密码 <input type="password" value="example"></label>'}, 'input-security 输入遮挡策略 auto|让浏览器按输入类型决定是否遮挡。仅用虚构文字测试，视觉遮挡不保护传输和存储。')
teach(ui,{...input,tags:['input'],markup:'<input type="range" aria-label="音量">'}, 'slider-orientation 滑块拖动方向 bottom-to-top|指定滑块从下至上增加。兼容布局可用 writing-mode 和 direction。')
teach(ui, { ...input, tags:['textarea','div','pre','section'],markup:'<textarea aria-label="留言">拖动右下角</textarea>',scope:'用于可调整大小的控件或 overflow 不是 visible、clip 的可调整盒子。' }, 'resize 手动调整尺寸 vertical|只允许上下拖动。试 both 或 horizontal，手机上未必有拖拽把手。','textarea { overflow: auto; max-width: 100%; @demo}')
teach(ui, scene('html body form input textarea select button','声明元素支持的配色方案，根元素上设置可影响页面原生控件。','这项声明不会自动改写所有自定义背景与文字色，仍要检查对比度。',input.markup,':root {@demo}'),'color-scheme 浏览器明暗方案 dark|试用 light dark 跟随用户偏好，观察输入框和滚动条。')
const button = scene('button a div span section img input label summary','作用于交互目标或其容器。试试悬停、点击、拖动或使用 Tab 键。','指针与键盘是两条输入路径。要禁用按钮请使用 disabled，并在逻辑中处理状态。','<button>加入书架</button>\n<p>尝试选中这一段文字。</p>','button, p { padding: 8px; @demo}')
teach(ui,button,`
cursor 鼠标指针 pointer|鼠标悬停时提示可点击，试用 help 或 crosshair。触摸屏通常不显示指针。
pointer-events 指针命中 none|让指针穿过目标。键盘仍可能聚焦，SVG 还有按填充或描边命中的取值。
user-select 文本选择 all|单击选中整段。text 允许选取部分内容，避免给整页设 none。
touch-action 手势处理 pan-y|保留浏览器纵向平移，横向滑动可交由组件处理。触控开始后再改通常来不及。
interactivity 交互状态 inert|禁止子树接收部分交互，试用 Tab 对照。需要兼容时可使用 HTML inert 属性。
window-drag 窗口拖动区域 move|面向允许拖动宿主窗口的环境。应只设在空白标题栏，避开按钮。`)
teach(ui,{ ...button,tags:['a','button'],markup:'<button interestfor="intro">查看简介</button><div id="intro" popover>海边散步</div>',style:'button {@demo}' },`
interest-delay 兴趣提示延迟 500ms 300ms|为支持 interestfor 的触发器设置打开、收起两个延迟。用指针稍作停留。
interest-delay-start 提示展开等待 600ms|延迟对悬停兴趣的响应，减少经过按钮时误触。
interest-delay-end 提示收起等待 350ms|让指针有时间从触发器移动到浮层。`)
for(const [dir,title] of Object.entries({up:'上',down:'下',left:'左',right:'右'})) {
  teach(ui,{ ...button, markup:'<button>起点</button> <button id="next">下一项</button>' },'nav-' + dir + ' 向' + title + '导航 #next|在支持方向键空间导航的系统中，将向' + title + '移动的目标指定为 id 为 next 的控件。','button:first-child {@demo}')
}
teach(ui,{ ...button, tags:containers.split(' '),markup:'<div><button>上一项</button><button>下一项</button></div>' },`
spatial-navigation-action 空间导航动作 focus|指定方向键优先移动焦点或滚动，需支持空间导航的设备。
spatial-navigation-contain 导航边界 contain|把一组可聚焦项组织成一个导航容器。
spatial-navigation-function 方向选择算法 grid|按网格几何关系选择下个焦点，比较 normal。`,'div {@demo}')
const over = '溢出与裁切'
teach(over, { ...scroll, markup:'<div><p>ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789</p><p>潮汐</p><p>海风</p></div>' },`
overflow 溢出处理 auto|有溢出才提供滚动。hidden 裁切但仍可脚本滚动，clip 不提供滚动容器。双值先 x 后 y。
overflow-x 水平溢出 scroll|只控制横轴。另一轴为 visible 时可能被计算为 auto。
overflow-y 垂直溢出 hidden|固定高度后隐藏超出内容，改为 auto 恢复可滚动性。
overflow-inline 行内轴溢出 auto|横排时控制左右，竖排时控制上下。
overflow-block 块轴溢出 scroll|横排时沿上下方向滚动，竖排随块堆叠方向改变。
overflow-clip-box 旧裁切参考盒 content-box|指定旧实现的裁切边界，现代裁切可从 overflow: clip 与 overflow-clip-margin 开始。`, 'div { width: 180px; height: 90px; border: 2px dashed; @demo}\np { height: 72px; }')
teach(over,paragraph,'text-overflow 单行省略 ellipsis|需要定宽、禁止软换行并裁去溢出。换成 clip 比较末端，删掉 nowrap 看原因。','p { width: 11em; overflow: hidden; white-space: nowrap; @demo}')
teach(over,paragraph,`
line-clamp 多行截断 2|保留前两行。兼容旧内核可组合 display: -webkit-box、-webkit-box-orient: vertical 与 -webkit-line-clamp。
max-lines 最大显示行数 2|多行截断的行数分量，常搭配 continue: discard 与 block-ellipsis。
block-ellipsis 块末省略标记 " … 更多"|设置截断时附加的文字，不能把真正可操作的链接藏在省略字符串中。
continue 超出内容的延续方式 discard|到达行数限制后丢弃剩余内容的显示，实际文本仍在文档中。`,'p { width: 10em; overflow: hidden; line-clamp: 2; @demo}')
const scrolling = '滚动与吸附'
teach(scrolling,scroll,`
scroll-behavior 程序滚动方式 smooth|影响跳转和滚动 API，普通滚轮速度由系统控制。测试时跳到页内锚点。
scroll-snap-type 滚动吸附轴与强度 y mandatory|纵向强制贴齐。换成 proximity 仅在接近目标时吸附，子项要设 scroll-snap-align。
overflow-anchor 滚动锚定 none|排除动态区域对滚动位置补偿的影响。真实页面可在上方插入内容检查。
scrollbar-color 滚动条配色 #3674ce #dbeafe|先滑块再轨道。系统覆盖式滚动条可能不显示轨道。
scrollbar-width 滚动条粗细 thin|选择较细的系统滚动条，auto 恢复默认。不要隐藏唯一可见的滚动提示。
scrollbar-gutter 滚动条占位 stable both-edges|给传统滚动条预留对称空间，减少布局跳动。覆盖式滚动条不占位。
scroll-axis-lock 滚动方向锁定 none|允许手势跨轴移动。要在横纵都溢出的触控区观察。
scroll-marker-group 滚动标记组 after|请求在滚动区后生成标记组。还需给子项的 ::scroll-marker 设置 content。
overscroll-container-type 越界容器类型 push|控制越界交互如何呈现额外内容，需要支持相关草案的实现。`)
for(const [part,axis] of Object.entries({'':'两轴','-x':'横向','-y':'纵向','-inline':'行内轴','-block':'块轴'}))
  teach(scrolling,scroll,'overscroll-behavior' + part + ' ' + axis + '边界行为 contain|滚到' + axis + '尽头时限制滚动传给外层。none 还会抑制默认边界效果。横向测试需先让内容横向溢出。')
teach(scrolling,target,`
scroll-snap-align 吸附对齐 center|把第二项的中心对齐滚动区域中心。对照 start 和 end。
scroll-snap-stop 吸附停靠强制性 always|快速滑动越过第二项时要求先停下，再继续滚动。
scroll-initial-target 初次滚动目标 nearest|初始布局时请求把目标置于最近可见位置，比较 none。`)
teach(scrolling,scene('nav ul div','将一组指向页面锚点的链接设为跟踪组。','用 :target-current 给当前链接设置醒目样式。目标需真实存在。','<nav><a href="#one">潮汐</a> <a href="#two">海风</a></nav><p id="one">一</p><p id="two">二</p>','nav {@demo}\na:target-current { color: tomato; }\np { height: 160px; }'),'scroll-target-group 跟踪当前锚点 auto|滚动正文时按链接目的地更新当前导航项。')
const cascade = '层叠与容器'
teach(cascade,{ ...box, tags:['html','body',...box.tags,...text.tags],tip:'自定义属性区分大小写，var() 的后备值只处理变量缺失或保证无效等情况。' }, '--* 自定义属性与变量 #0d9488|用 --accent 定义任意名称，再以 var(--accent, teal) 读取。常规变量会继承，@property 可以改变继承规则和类型。','article {@demo  border: 3px solid var(--accent, teal); color: var(--accent, teal); }')
teach(cascade, box, `
all 整体重置 unset|对可继承属性取继承值，其他取初始值。试 initial、inherit、revert、revert-layer。不会重置 direction、unicode-bidi 或 CSS 变量。
visibility 可见性 hidden|内容隐藏但保留占位，换回 visible。需要整体移除占位时使用 display: none。
display-visibility 显示参与控制 none|草案中用于独立控制是否生成布局。普通实现可用 display: none。
zoom 布局缩放 125%|同时改变排版占用的大小。对比 transform: scale(1.25) 的视觉变换。
contain 渲染隔离 layout paint|限制布局和绘制影响范围，越界内容可能被裁掉。增加 size 前要先给定尺寸。
content-visibility 内容渲染时机 auto|允许引擎跳过屏外内容的渲染，常配 contain-intrinsic-size 预留空间。`)
const container = scene(containers,'写在提供尺寸的祖先上。后代通过 @container 查询该祖先，自身不能用自己的尺寸查询直接给自己设样式。','窄屏预览与桌面预览可能命中不同规则。查询依据是容器内容区而非屏幕宽度。','<section><p>调整预览宽度试试</p></section>',
  'section { container: shelf / inline-size; @demo}\n@container shelf (min-width: 240px) {\n  p { ' + paint + ' }\n}')
teach(cascade,container,`
container 容器查询简写 shelf / inline-size|斜杠前命名，后面开启行内尺寸查询。把名字改掉观察后代的规则是否匹配。
container-name 查询容器名称 shelf|让后代按名字找到匹配祖先。只命名不会开启尺寸查询。
container-type 容器查询类型 inline-size|开启行内尺寸查询。size 开启双轴，需留意高度塌陷，normal 回到普通容器。`)
for (const [end,label] of Object.entries({'-size':'宽高','-width':'宽','-height':'高','-inline-size':'行内尺寸','-block-size':'块尺寸'})) {
  teach(cascade,box,'contain-intrinsic' + end + ' 隔离时的占位' + label + ' 110px|大小隔离或跳过渲染时给' + label + '提供估算值。加 auto 可让浏览器记住之前测得的实际尺寸。','article { contain: size; width: fit-content; ' + paint + ' @demo}')
}
teach(cascade,scene(textTags,'写在行内片段或会跨栏、跨页分割的盒子上。','让内容至少折成两段，对照每段的边框和背景。','<p><span>海岸书屋 · 和朋友一起参加周末读书会</span></p>','p { width: 9em; line-height: 2; }\nspan { border: 2px solid; padding: 3px; @demo}'),'box-decoration-break 跨行盒装饰 clone|每段独立绘制装饰，slice 把整体绘制结果切开。')

import { boxTags, paragraph, prose, scene, teach, textTags } from './model'
const inline = '行内与基线'
teach(inline,scene('span img sup sub a code button input td th text tspan','主要用于行内级盒、表格单元格或 SVG 文字。vertical-align 作用于行内内容或单元格，普通块的整体居中用布局对齐。','先区分基线与几何中心。字体、行高和不同元素的默认基线会影响最后位置。','<p>海面 <span>坐标</span> 32°</p>','p { font-size: 32px; }\nspan { font-size: 16px; background: #3179ed30; @demo}'),`
vertical-align 行内垂直对齐 middle|行内元素中点对齐父级基线加半个 x 高度。单元格中则控制内容在格内的垂直位置。
alignment-baseline 对齐使用的基线 central|选择当前行内盒与父级使用哪一种基线对齐。SVG 文字中常见。
baseline-shift 基线偏移 super|在对齐后抬高至上标位置。长度可指定明确位移，负值下移。
baseline-source 基线来源 last|从包含多行内容的独立行内盒取最后一条基线。可将 span 改为 inline-block 并插入换行。
dominant-baseline 主导基线 central|选择后代排版对齐所依据的主基线，也常用于 SVG text。
inline-sizing 行内尺寸策略 stretch|控制行内盒在其行框中的尺寸分配，配合不同字号对照。`)
teach(inline,paragraph,`
initial-letter 首字下沉 2 2|首个数字决定放大高度，第二个决定下沉行数。用 ::first-letter 选中首字。
initial-letter-align 首字对齐 ideographic|让首字按表意文字基线对齐，拉丁文可选 alphabetic。
initial-letter-wrap 首字绕排 all|决定后续文字是否沿大号首字外形绕排，比较 none 与 first。`, 'p { max-width: 14em; }\np::first-letter { initial-letter: 2; color: #2873e1; @demo}')
teach(inline,paragraph,`
block-step 块高度步进 32px center|把块的占用高度对齐节奏网格，组合步长与额外空间的分配方式。
block-step-size 块步长 24px|按指定非负长度把块尺寸调整为步长的整数倍。
block-step-align 步进空间对齐 center|控制对齐后剩余空间分到前端、后端或两侧。
block-step-insert 步进空间插入位置 padding-box|选择把步进产生的空间加到内边距、外边距或内容区。
block-step-round 步进取整 nearest|选择向上、向下或就近取整，向下可能带来溢出。
line-height-step 行高步长 12px|让行盒高度按指定步长对齐，适合观察多种字号的基线节奏。
line-grid 建立行网格 create|创建共享的行排版网格，让后代按网格对齐。
line-snap 文本行吸附 baseline|在行网格中对齐各行的基线，配合祖先的 line-grid。
box-snap 盒子网格吸附 block-start|将盒子起点吸附到行网格，常用于与正文并排的图片。`, 'body { line-grid: create; }\np { line-height: 1.5; block-step-size: 32px; background: #3179ed26; @demo}')
const shapes = '浮动与环绕'
const wrap = scene('img figure aside div span section article','让盒子移到行的一侧，为相邻的普通流文字留出绕排区域。形状环绕通常依赖 float，Flex 和 Grid 项不参与普通浮动。','shape-outside 改变文字环绕边界，裁切图像还需 clip-path。可在外层使用 display: flow-root 包含浮动。','<aside>岛</aside>' + prose,
  'aside { width: 86px; height: 86px; float: left; background: #26b1ed66; border-radius: 50%; text-align: center; shape-outside: circle(50%); @demo}')
teach(shapes,wrap,`
float 浮动方向 right|让图形靠右，文字从左侧绕过。改成 none 后回到普通流。
shape-outside 外部绕排形状 ellipse(38% 50%)|定义椭圆排斥区域。可用 circle()、polygon() 或带透明通道的图片。
shape-margin 环绕留白 14px|扩展绕排形状，避免文字紧靠边缘。仍受浮动的外边距盒限制。
shape-image-threshold 轮廓透明阈值 0.45|让 shape-outside 使用带透明渐变的图像后，只有超过阈值的部分参与环绕。
wrap-flow 排斥区流向 both|CSS Exclusions 草案允许文字从排斥盒两边流过，普通网页可先用浮动与形状。
wrap-through 继承外部排斥区 none|限制外部排斥区域对当前内容的影响，比较 wrap。
float-defer 浮动推迟页数 1|在支持分页浮动的排版器中将图表推迟到下一片段。
float-offset 浮动额外偏移 12px|在分页布局中相对浮动参考边移动图表。
float-reference 浮动参照区域 page|指定浮动参照页面、分栏或行内区域，依赖分页浮动实现。`)
teach(shapes,{...wrap,tags:['p','div','section','footer','h2']},'clear 清除相邻浮动 both|让段落避开同一格式化上下文中更早的左右浮动，改为 none 观察绕排。',wrap.style.replace('@demo','')+'\np {@demo}')
teach(shapes,paragraph,`
shape-inside 内部文字形状 circle(50%)|让容器中的文字在圆形区域内排布，需要实现 CSS Shapes 的对应草案。
shape-padding 内部形状留白 12px|收缩可排文字的形状区域，避免文字贴着轮廓。`,'p { width: 180px; height: 180px; shape-inside: circle(50%); @demo}')
const paged = scene('article section p div h1 h2 figure table li','用于多栏、分页或专用出版排版。标题、图表和正文的分割规则要配合上下文。','普通连续滚动窗口不会出现真实分页。可把示例复制到独立文件，在打印预览或支持对应模块的排版器中测试。','<section><h2>第一章</h2>' + prose + '</section>', 'section { columns: 2; }\np {@demo}')
teach('多栏与分页',paged,`
break-before 片段前分隔 column|强制段落从新栏开始。打印时可用 page，avoid 尽量避免分隔。
break-after 片段后分隔 avoid|尽量让本元素和下一段留在同一片段。适合用在小标题。
break-inside 避免内部断开 avoid|尽量保持图文或卡片完整。内容比整页还高时仍可能被分开。
orphans 页底最少行数 3|跨页段落在上一页底部至少留三行。需要段落能产生多行。
widows 页顶最少行数 3|跨页段落在下一页顶部至少留三行，与 orphans 配套。
margin-break 分页处的外边距 keep|决定分页边缘是否保留原本的外距。discard 丢弃。
page 命名页面 chapter|把内容分配给 @page chapter。正式排版时给该页面单独定义尺寸和页边距。
page-break-after 旧式后分页 always|强制本元素后换页。迁移到 break-after: page。
page-break-before 旧式前分页 always|强制本元素前换页。迁移到 break-before: page。
page-break-inside 旧式内部分页 avoid|避免内容被分页切开。迁移到 break-inside: avoid。
bookmark-label 出版书签名称 content(text)|使用元素文本作为导出目录的书签标签。
bookmark-level 出版书签层级 2|分配为二级书签，顶层通常从 1 起。
bookmark-state 书签展开状态 closed|导出时请求折叠子书签，阅读器仍可覆盖。
string-set 命名字符串 chapter content(text)|保存当前内容，页边距盒中可用 string(chapter) 重复章名。
copy-into 复制内容到命名流 notes text|提取目标的文字副本，供分页排版器在指定位置复用。
footnote-display 脚注排版 inline|对 float: footnote 的内容设置脚注区内的排列方式。
footnote-policy 脚注分页策略 line|当脚注放不下时，把引用所在行和脚注一同移动。
flow-into 命名内容流 story|把内容送入命名流，另一个区域以 flow-from 接收。CSS Regions 属于专门排版方案。
flow-from 区域接收内容流 story|从同名 flow-into 读取内容。需要支持区域链的排版器。
region-fragment 末区域溢出 break|规定内容在最后一个区域边界处的延续行为。`)
const speech = scene(textTags,'为语音合成媒体指定朗读方式，通常放在 @media speech 规则中。','普通浏览器预览不会合成这些声音。读屏软件不一定采用该属性，文档结构与语义仍要清晰。','<p>海岸书屋 2026</p>','@media speech {\n  p {@demo  }\n}')
teach('语音媒体',speech,`
speak 朗读开关 auto|按语音规范跟随元素显示状态。部分内核仅识别旧版 normal 等值，切勿用它隐藏必要信息。
speak-as 朗读解释 digits|逐个数字读出编号，试用 spell-out 逐字母读出。
voice-balance 声道平衡 left|把说话位置偏向左侧，center 恢复居中。
voice-duration 朗读总时长 4s|让合成器尝试在四秒内读完文本，过短会影响理解。
voice-family 语音角色 female|选择可用的合成语音，实际声音由设备提供。
voice-pitch 基础音高 high|提高整体音调，比较 low 与 medium。
voice-range 音高变化范围 high|让语调有更宽的起伏，与基础音高分开控制。
voice-rate 朗读速度 slow|整体减慢语速，也可用百分比微调。
voice-stress 朗读重音 strong|强调当前短语。语义强调仍应使用 strong 或 em。
voice-volume 朗读音量 medium|选择相对音量级别，最终响度由用户设备决定。
cue 前后提示音 url("hint.wav")|在朗读前后插入提示音，需要在独立项目提供本地文件。
cue-before 开头提示音 url("start.wav")|先播放本地提示音，再朗读内容。
cue-after 结尾提示音 url("end.wav")|朗读结束后播放本地音频文件。
pause 前后停顿 300ms 600ms|先写开始前，再写结束后。与相邻内容的停顿可能合并。
pause-before 朗读前停顿 strong|在语段开始前引入明显的韵律停顿。
pause-after 朗读后停顿 600ms|给段落结束留下换气间隔。
rest 前后静默 250ms 500ms|保留语音内容与提示音之间的静默间隔。
rest-before 开始前静默 250ms|在开始提示音之后、正文语音之前留白。
rest-after 结束后静默 500ms|在正文语音之后、结束提示音之前留白。`)
const space = scene(boxTags,'空间布局草案面向三维浏览上下文。示例用父级建立空间容器，再观察门户或子项。','普通二维 WebView 通常不实现这组草案。保留可用的平面布局，避免依赖深度才能阅读。','<section><article>星图</article></section>','section { spatial: portal; }\narticle { position: absolute; @demo}')
teach('空间布局草案',space,`
spatial 空间容器模式 portal|创建空间门户，page 表示页面级场景。
environment 环境设置 --room 1 30deg|按名称选择场景环境，可同时指定强度与旋转。
environment-map 环境图 --room|引用命名的空间环境贴图，需有对应资源。
environment-intensity 环境强度 0.7|以数值控制环境作用强度，0 关闭强度。
environment-rotate 环境旋转 y 45deg|将空间环境绕纵轴转动，观察照明与反射方向。
front-limit 前方深度上限 200px|限制场景朝观察者方向可用的距离。
portal-action 门户操作 orbit|允许对门户执行环绕观察，另可测试 resize 和 pan。
portal-stage 门户舞台边界 12px|设置门户场景可用空间的边界距离。
portal-transform 门户变换 rotateY(30deg)|变换门户中的空间场景，和普通元素的 transform 区分。
z-align-items 深度轴项目对齐 center|为直接子项指定深度方向的默认位置。`,'section {@demo}')
teach('空间布局草案',space,`
position-context 空间定位上下文 anchor|选取锚点提供的空间参考，container 使用容器。
z-align-self 单项深度对齐 front|覆盖父级的深度对齐，放到前侧。`)
for (const [key,title] of Object.entries({front:'前',back:'后',left:'左',right:'右',top:'上',bottom:'下'}))
  teach('空间布局草案',space,'inset-' + key + ' 空间' + title + '侧偏移 20px|以空间参考盒的' + title + '侧为基准留出距离，和二维定位偏移分开理解。')

import { list, paragraph, scene, teach, text } from './model'
const fonts = '字体与字形'
teach(fonts, text, `
font 字体综合简写 italic 700 20px/1.6 Georgia, serif|字号和字体族必填。斜杠后是行高，前面可加字形和粗细。省略的子属性会被重置。
font-family 字体族与回退 Georgia, "Microsoft YaHei", serif|浏览器逐个字形寻找可用字体。包含空格的名称用引号包围，最后保留通用字体族。
font-size 字号 1.5rem|rem 相对根字号，em 在此相对父字号。默认根字号 16px 时 1.5rem 为 24px。
font-weight 字重 700|400 接近 normal，700 对应 bold。可变字体能在自身字重范围内连续变化。
font-style 字体倾斜 italic|italic 优先选择设计好的斜体，oblique 可附倾斜角。用 normal 恢复直立。
font-width 字形宽度 75%|请求压缩字体，100% 为常规宽度。不会直接改变元素盒子的宽度。
font-stretch 传统字宽选择 condensed|在可选字体中找窄体。新定义可参考 font-width。
font-size-adjust 回退字号补偿 0.52|按小写 x 高度与字号的比值调整替代字体，减少切换字体后的视觉跳变。
font-feature-settings 字体底层特性 "liga" 0, "tnum" 1|用四字符标签控制 OpenType 功能。示例关闭标准连字并请求等宽数字。
font-kerning 字偶距 normal|利用字体提供的成对间距，输入 AV、To 后与 none 比较。
font-language-override 语言字形覆盖 "TRK"|向字体请求特定语言的变体。实际文档语言仍用 lang 指明。
font-optical-sizing 光学尺寸 auto|可变字体有 opsz 轴时按字号调整字形细节。none 关闭自动调整。
font-palette 彩色字体调色板 dark|为支持多调色板的彩色字体选择配色，试用 light 或经 @font-palette-values 声明的名称。
font-variation-settings 可变字体轴 "wght" 620, "wdth" 90|按字体提供的轴名和范围设置。常规粗细优先使用 font-weight。
font-synthesis 人工字形合成 none|禁止浏览器伪造缺失的粗体、斜体等样式，检查是否需要补充字库。
font-synthesis-weight 人工粗体 none|设置 font-weight: bold 后，比较缺少粗体文件时是否人工加粗。
font-synthesis-style 人工斜体 none|在使用 italic 时禁止模拟倾斜。保留真实斜体字体的效果。
font-synthesis-position 人工上下标 none|配合 font-variant-position，禁止合成字体缺失的上下标字形。
font-synthesis-small-caps 人工小型大写 none|配合 small-caps，阻止把普通大写缩小来伪造小型大写。
font-variant 字体变体简写 small-caps tabular-nums|组合多组排版特性。改成 normal 重置所有变体。
font-variant-alternates 替代字形 historical-forms|请求字体的历史字形，命名集合需由 @font-feature-values 建立。
font-variant-caps 大小写字形 small-caps|让小写字母显示为小型大写，保留原有文本。
font-variant-east-asian 东亚字形与字宽 traditional full-width|请求繁体变体与全角字形。字库需要有对应映射，不能代替翻译。
font-variant-emoji 表情符号呈现 emoji|给有文本和表情两种呈现方式的字符请求彩色表情样式。
font-variant-ligatures 连字策略 no-common-ligatures|关闭常用连字。输入 fi、ffl 并与 normal 对比。
font-variant-numeric 数字字形 tabular-nums|让数字使用相同宽度，适合账单和倒计时。对照 proportional-nums。
font-variant-position 上下标字形 super|请求字体内置上标字形，sub 对应下标。语义上的上下标仍使用 sup 和 sub。
font-smooth 字体平滑 always|旧实现的抗锯齿提示，平台差异大。正常正文保留系统绘制。`)
const type = '文字与换行'
teach(type, text, `
line-height 行高 1.8|无单位倍数按当前字号计算。与固定 24px 比较，子级字号变化时继承倍数通常更合适。
letter-spacing 字符间距 0.12em|用随字号缩放的长度拉开字符，负值会收紧。注意连字和可读性。
word-spacing 词间距离 0.5em|主要调整分隔符带来的间距，中文连续字通常应改 letter-spacing。
text-transform 大小写转换 uppercase|视觉转换成大写，试试 lowercase 和 capitalize。原始字符串保持不变。
text-shadow 字形阴影 2px 3px 4px #2563eb88|依次为水平、垂直、模糊和颜色。用逗号叠加多层，不接受盒阴影的扩散值。
text-autospace 中西文自动间距 normal|在汉字与拉丁字母或数字间自动插入间距。输入“学习CSS第3课”并对比 no-autospace。单独指定 ideograph-alpha 等选项需要额外的内核支持。
text-autospace-size 自动间距大小 0.25|调整中西文自动留空的比例，必须有相邻的不同文字类型。
text-spacing 东亚文字间距简写 auto|组合自动间距和标点留白策略。比较连续中文标点。
text-spacing-trim 标点留白裁减 trim-start|调整行首全角标点周围的空白，配合引号或括号测试。
text-size-adjust 移动端字号调整 100%|控制浏览器针对窄屏自动放大文字的算法，桌面可能不生效。不要禁用用户缩放。
text-rendering 文字渲染偏好 optimizeLegibility|向排版引擎提示偏好可读性。SVG text 也可使用，具体行为由引擎决定。`)
teach(type, paragraph, `
text-align 行内内容对齐 center|只对齐容器里的文字或行内盒。块自身水平居中可设宽度再用 margin-inline: auto。
text-align-all 行组默认对齐 end|设定正文行的对齐方式，末行另由 text-align-last 控制。常用回退为 text-align。
text-align-last 末行对齐 right|只改变最后一行及强制换行之前的行。与两端对齐组合测试。
text-group-align 多行文字组对齐 center|按最长一行形成整体，再居中整组。对照逐行居中的 text-align。
text-indent 首行缩进 2em|按当前字号缩进两个字宽。试负值并增加行首内边距形成悬挂缩进。
text-wrap 折行简写 balance|尝试均衡短标题的各行长度。nowrap 关闭软换行，pretty 侧重正文。
text-wrap-mode 允许自动换行 nowrap|移除普通软换行机会，可能引起横向溢出。
text-wrap-style 换行优化策略 pretty|改善段尾过短等排版问题，前提是允许自动折行。
white-space 空白与换行 pre-wrap|保留空格和源文件换行，同时允许折行。比较 normal、nowrap、pre 和 pre-line。
white-space-collapse 空白折叠 preserve|保留原有空白。collapse 合并连续空格，preserve-breaks 保留换行。
white-space-trim 边缘空白裁减 discard-before discard-after|移除内容首尾空白，比较带换行的缩进文本。
word-break 单词断行 break-all|必要时可在单词内部断行，keep-all 则减少东亚文字的换行点。
overflow-wrap 超长字符串折行 anywhere|为无法放下的长单词提供断点。缩窄预览试试 URL，比较 break-word 的最小内容宽度。
word-space-transform 词边界空格 ideographic-space|在可识别的词边界插入全角间隔，依赖分词能力。
line-break 东亚禁则 strict|调整标点附近允许断行的位置。换成 loose 或 anywhere 对比。
hanging-punctuation 标点悬挂 first last|让首尾标点有机会伸到行框外，观察开闭引号。
line-padding 行首尾内距 0.5em|给文字行两端留白，在有底色的多行文本中观察。
text-fit 文字适配 shrink|按可用空间缩小排版，不能依赖它替代响应式字号与正常换行。
text-box 文字盒裁边 trim-both cap alphabetic|按大写高度和字母基线裁减两端留白，适合需要精确对齐的标题。
text-box-trim 文字盒裁边方向 trim-both|裁减首行上方与末行下方留白。试 trim-start 和 trim-end。
text-box-edge 字形边缘参考 cap alphabetic|指定裁边参考线。搭配 text-box-trim: trim-both 才能看到变化。
line-fit-edge 行盒边缘依据 cap alphabetic|影响行内内容参与行盒尺寸计算时采用的字形边界。
wrap-before 元素前折行偏好 avoid|抑制目标之前的换行机会，适合与前文保持关联的标记。
wrap-after 元素后折行偏好 avoid|减少目标之后断开的机会，可用于短前缀。
wrap-inside 内部折行偏好 avoid|尽量让短片段作为整体留在同一行。`)
teach(type, paragraph, 'text-justify 两端对齐算法 inter-character|在字符间分配空间。换 inter-word 比较按词间空白分配的效果。','p { max-width: 14em; text-align: justify; @demo}')
teach(type, {...paragraph, tags:['pre','code','textarea','p'],markup:'<pre>01\t海风\n02\t潮汐</pre>'}, 'tab-size 制表符宽度 4|保留制表符时以四个空格宽度为一档，也可以给长度。空白被折叠时看不到变化。','pre {@demo}')
teach(type, paragraph, `
hyphens 自动断词 auto|依据 lang 和断词词典拆开长单词。manual 只允许显式断词点。
hyphenate-character 断词标记 "‐"|指定断行时显示的连接符，可试用自定义字符串。
hyphenate-limit-chars 断词字数约束 6 3 2|依次是最短单词、断点前最少字符、断点后最少字符。
hyphenate-limit-last 末行断词限制 always|限制段落或分栏最后一行拆分单词。可指定 column 或 page。
hyphenate-limit-lines 连续断词行上限 2|限制连续以断词结束的行数，避免右边缘密集出现连字符。
hyphenate-limit-zone 断词容忍区 12%|当行尾剩余空白处于允许范围时，尽量不拆词。`, 'p { width: 9em; hyphens: auto; @demo}')
const decoration = '文字装饰'
teach(decoration, text, `
text-decoration 装饰线简写 underline wavy #e64a40 2px|组合类型、线型、颜色和粗细。父级画的装饰线不能简单在后代用 none 取消。
text-decoration-color 装饰线颜色 #db2777|独立于文字颜色设置装饰线色。配合 underline 等线条类型。
text-decoration-line 装饰线位置 underline overline|同时画上、下两条线。line-through 表示穿过文字。
text-decoration-style 装饰线型 wavy|试试 double、dotted、dashed 与 solid。
text-decoration-thickness 装饰线粗细 0.14em|按字号指定粗细，也可选 from-font 读取字体建议。
text-decoration-inset 装饰线两端缩进 0.25em|缩短两端，让相邻装饰线视觉上分离。
text-decoration-skip 装饰避让简写 none|关闭自动跳过规则，观察行内盒和文字间的装饰连续性。
text-decoration-skip-ink 避让下伸笔画 none|对照 auto，检查 g、p、y 的下伸部分是否与下划线相交。
text-decoration-skip-box 避让行内盒 all|在替换元素或独立行内盒附近跳过装饰线。
text-decoration-skip-self 跳过自身装饰 skip-underline|在后代盒上请求跳过祖先传来的下划线。
text-decoration-skip-spaces 跳过空白 all|决定空格位置是否仍画装饰线。
text-underline-offset 下划线间隔 0.32em|增加文字与下划线的距离，避免遮住笔画。适当增大行高。
text-underline-position 下划线基准 under|让线接近字形下方。竖排可比较 left 和 right。`, 'p { font-size: 22px; text-decoration: underline; @demo}')
teach(decoration, text, `
text-emphasis 着重号简写 filled dot #dc2626|组合着重号的形状和颜色，适合给中文短语加重点。
text-emphasis-color 着重号颜色 #dc2626|单独给着重号染色，不影响正文。
text-emphasis-position 着重号方位 under right|横排显示在下方，竖排在右侧。对应值可用 over 和 left。
text-emphasis-skip 着重号避让 spaces punctuation symbols|跳过空白、标点与符号。
text-emphasis-style 着重号样式 open circle|换空心圆或 filled sesame 比较字形。`, 'p { line-height: 2.2; text-emphasis: filled dot; @demo}')
teach('书写方向与注音', text, `
direction 基础文字方向 rtl|设置从右向左的基础方向，start 也随之改变。文档语义优先用 HTML 的 dir。
unicode-bidi 双向文本隔离 isolate|把片段和周围内容分开进行双向排序。用户提供的方向未知文本可考虑 bdi。
writing-mode 书写模式 vertical-rl|行内从上往下，行从右向左推进。对照 vertical-lr 与 horizontal-tb。`)
teach('书写方向与注音', {...text,markup:'<p>海边<span>12</span>月 CSS</p>'}, `
text-orientation 竖排字形方向 upright|竖排中让拉丁字母保持直立，对比 mixed。
text-combine-upright 竖排横向组合 all|把竖排内的一小组数字横向塞进一个字位。`, 'p { writing-mode: vertical-rl; }\nspan {@demo}')
teach('书写方向与注音', scene('ruby rt', '用于 ruby 注音结构。rt 放读音，基础文字紧跟在对应注音之前。', '真实效果受书写方向、文字长度与浏览器的注音排版支持影响。', '<ruby>潮<rt>cháo</rt>汐<rt>xī</rt></ruby>', 'ruby { font-size: 32px; @demo}'), `
ruby-position 注音位置 under|将读音置于基础文字下侧，可改成 over。
ruby-align 注音对齐 center|较短的基础文字或注音居中，比较 space-around 的分配方式。
ruby-merge 合并相邻注音 merge|允许相邻注音合并为一组，与 separate 比较。
ruby-overhang 注音悬伸 spaces|限制较长注音向邻近内容伸出时可用的区域。`)
teach('列表与计数', list, `
list-style 列表标记简写 square inside|组合方形标记与内部位置。未写的图片标记会被重置。
list-style-position 标记内外位置 inside|标记作为第一段行内内容排列。outside 把标记放到内容盒外。
list-style-type 标记类型 decimal-leading-zero|使用带前导零的编号。可改为 disc、lower-alpha 或中文计数风格。
list-style-image 标记图像 radial-gradient(teal, skyblue)|用图片替代项目符号，保留 list-style-type 作为回退。
marker-side 列表标记所在侧 match-parent|使用父级方向安排标记，适合混合书写方向的列表。`)
teach('列表与计数', { ...list, tags:['ol','ul','li','section','h2','div','p','span'], tip:'计数器必须使用同一个名字。用 ::before 或 ::after 的 content 读取值。' },
  'counter-reset 新建计数器 chapter 3|在列表外层建立初始值，子项加一后从 4 开始。','ol {@demo}\nli { counter-increment: chapter; list-style: none; }\nli::before { content: counter(chapter) " · "; }')
teach('列表与计数', list, `
counter-increment 递增计数器 chapter 2|每个 li 把 chapter 增加 2，负数可倒数。观察自动生成的编号。
counter-set 改写计数器 chapter 5|在已有作用域将计数值设为 5。试把选择器限定到第二个 li。`, 'ol { counter-reset: chapter; }\nli { list-style: none; @demo}\nli::before { content: counter(chapter) " · "; }')
teach('列表与计数',scene('span p a li h2 button div label','通常设在 ::before 或 ::after 伪元素。可用字符串、attr() 或 counter() 生成辅助文字。','重要信息保留在 HTML 中。伪元素依赖宿主，img 等替换元素通常不生成这类子盒。','<p data-no="07">潮汐</p>','p::before { color: #2876d7; @demo}'),'content 生成内容 "第 " attr(data-no) " 期 · "|读取宿主的 data-no 并拼接字符串。换成空字符串仍能生成装饰盒。')
teach('列表与计数',scene('q blockquote p span','定义 open-quote 和 close-quote 使用的符号。嵌套层次可以分别给出。','blockquote 默认未必自动插入引号，需要用伪元素生成。','<q>海边的<q>星光</q></q>','q {@demo}'),'quotes 多级引号 "「" "」" "『" "』"|每一对先写左引号再写右引号，内层引用取第二对。')

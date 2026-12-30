// Additional names in the W3C CSS property index, outside the Webref / MDN snapshots.
// “property-name” and “background-tbd” are placeholders, not authored properties.
import { facts, topics, type Scene } from './model'

function supplement(reference: string, source: string, rows: string, status = '历史提案', demo?: Scene) {
  const base = topics.get(reference)!
  for (const row of rows.trim().split('\n')) {
    const [description, note, syntax, initial] = row.split('|')
    const [name, title, ...value] = description.split(' ')
    if (facts[name]) throw Error('Reconcile CSS index supplement: ' + name)
    const url = source.replace('$', name)
    facts[name] = { status, source: url, syntax: syntax?.replace(/¦/g,'|'), initial }
    topics.set(name, {name,title,category:base.category,demo:demo ?? base.demo,value:value.join(' '),note})
  }
}
supplement('animation-timing-function','https://drafts.csswg.org/css-animations-2/#propdef-$',
  'animation-easing 整轮动画缓动 ease-in-out|把缓动施加到一轮动画的整体进度。与控制两帧之间节奏的 animation-timing-function 对照，加入中间关键帧更容易区分。|[ auto ¦ <easing-function> ]#|auto','草案')
supplement('grid-auto-flow','https://www.w3.org/TR/2026/WD-css-grid-3-20260121/#propdef-$',`
item-direction 统一自动排列方向 column|曾提议统一弹性布局和网格的主方向，实际可用 flex-direction 或 grid-auto-flow。|auto ¦ row ¦ column ¦ row-reverse ¦ column-reverse|auto
item-track 统一轨道方向 row|与 item-direction 并列过的草案命名，表示沿行还是沿列添加项目。|auto ¦ row ¦ column ¦ row-reverse ¦ column-reverse|auto
item-wrap 统一换行策略 wrap|控制项目填满轨道后是否折行，弹性容器可改用 flex-wrap。|[ auto ¦ nowrap ¦ wrap ] ¦¦ [ normal ¦ reverse ] ¦ wrap-reverse|auto
item-cross 跨轴排列方向 wrap-reverse|与 item-wrap 并列的候选写法。请求换行时逆向堆叠。|[ auto ¦ nowrap ¦ wrap ] ¦¦ [ normal ¦ reverse ] ¦ wrap-reverse|auto
item-pack 轨道密排 dense|尝试以随后的项目填补前方孔洞。实际网格可用 grid-auto-flow: dense。|normal ¦ dense ¦¦ balance|normal
item-flow 项目流简写 row wrap|组合方向、换行、密排与容差。这组名称源自网格布局早期提案，普通项目使用各布局的专用声明。
flow-tolerance 排列容差 16px|旧网格提案在放置项目时允许的轨道长度差异，另见 fit-tolerance。|normal ¦ <length-percentage> ¦ infinite|normal`)
supplement('grid-template-areas','https://drafts.csswg.org/css-template/#chains0','chains 模板区域链 a b|旧模板布局曾提议让内容依次流过指定区域。当前 Grid 的命名区域不会自动串联内容。|none ¦ <identifier>+ [ , <identifier>+ ]*|none')
supplement('grid-area','https://drafts.csswg.org/css-template/#flow0','flow 旧模板槽位 a|把项目分配给名为 a 的槽位。现代网格需在父级声明区域，再为子项写 grid-area: a。')
const markers = 'https://svgwg.org/specs/markers/'
supplement('marker',markers+'#MarkerPatternProperty','marker-pattern 沿线标记图案 url(#dot) 24px|在路径上按固定间隔重复标记，不要求每个位置都有顶点。|<marker-gap>? <marker-ref-group> [ <marker-gap> <marker-ref-group> ]* <marker-gap>?|none','草案')
supplement('marker',markers+'#MarkerSegmentProperty','marker-segment 线段中点标记 url(#dot)|尝试在每段中间重复同一个 marker。marker-mid 则标在内部顶点。|none ¦ <marker-ref>|none','草案')
for (const side of ['left','right']) {
  const title = side === 'left' ? '左' : '右'
  supplement('marker',markers + '#MarkerKnockout' + (side === 'left' ? 'Left' : 'Right') + 'Property',
    'marker-knockout-' + side + ' 标记' + title + '侧让位 3px|在标记的' + title + '侧为轮廓留出距离，避免线条穿过标记。|<knockout-offset> ¦ <knockout-shape> [ at <knockout-offset> ]?|0',
    '草案', {...topics.get('marker')!.demo, tags:['marker'],scope:'写在 SVG 的 marker 定义上，引用它的图形决定标记出现在哪里。',style:'polyline { marker: url(#dot); }\nmarker {@demo}'})
}
supplement('scroll-initial-target','https://www.w3.org/TR/2024/WD-css-scroll-snap-2-20240723/#propdef-$','scroll-start-target 旧初始滚动目标 auto|早期草案提出把当前子项设为初次打开时的滚动目标。另见 scroll-initial-target。|none ¦ auto|none')
supplement('text-decoration','https://www.w3.org/TR/2022/WD-css-text-decor-4-20220504/#propdef-$','text-decoration-skip-inset 旧装饰线内侧避让 auto|在旧草案中自动处理装饰线与盒内侧的交界。与设置长度的 text-decoration-inset 分开。|none ¦ auto|none')
supplement('string-set','https://drafts.csswg.org/css-gcpm/#propdef-running','running 页眉元素副本 chapter|备选提案把当前元素复制为动态页眉来源。与 position: running(chapter) 移走原元素的方案不同。|<custom-ident>|none','草案')
supplement('speak','https://www.w3.org/TR/2011/REC-CSS2-20110607/aural.html#propdef-$',`
azimuth 水平声源方位 left|旧听觉样式中让声音来自左方。现代语音媒体可参看 voice-balance。
elevation 垂直声源方位 above|将声源放在听者上方，需要能模拟空间方位的设备。
pitch 基础音调 high|指定合成语音的平均音高，参看 voice-pitch。
pitch-range 音高起伏 65|在旧范围 0 至 100 中增大语调变化，参看 voice-range。
play-during 朗读背景音 none|控制朗读期间是否同时播放背景声音。none 关闭合成背景层。
richness 语音丰富度 70|调节语音音色的丰满程度。早期听觉模型使用 0 至 100。
speak-header 表头朗读频率 always|朗读每个数据单元格时附带对应表头，HTML 中仍应正确标记 th。
speak-numeral 数字朗读方式 digits|将数字按位读出，现代写法可参看 speak-as: digits。
speak-punctuation 标点朗读方式 code|要求明确读出标点，适合代码或校对场景。
speech-rate 合成语速 slow|降低朗读速度，参看 voice-rate。
stress 重音强度 65|调整重音的强弱，参看 voice-stress。
volume 语音音量 medium|指定相对音量，参看 voice-volume。`,'已弃用')

import { box, card, containers, paint, scene, scroll, target, teach, tiles, tileStyle } from './model'

const position = '定位与锚点'
const pos = scene('div span aside article button img header footer nav section a dialog', '写在已定位的盒子上。absolute 参照最近的定位包含块，relative 偏离原位置，sticky 还需要滚动空间。', '默认 static 下几何偏移通常不起作用。绝对定位脱离常规流，父级最好显式建立包含块。', '<section><span>浮签</span></section>',
  'section { position: relative; height: 140px; border: 2px dashed #80a6cb; }\nspan { position: absolute; background: #bae6fd; color: #164998; padding: 8px; @demo}')
teach(position, pos, 'position 定位方式 absolute|换成 relative 或 static，比较占位和偏移。fixed 通常相对视口定位，sticky 常搭配 top: 0。',
  'section { position: relative; height: 150px; border: 1px dashed; }\nspan { top: 24px; right: 12px; background: #4787ef35; @demo}')
teach(position, { ...pos, scope: '用于定位元素，以及 flex 和 grid 项目。在同一个层叠上下文中比较绘制顺序。' },
  'z-index 层叠层级 2|改为 -1 观察相交的两块。父级建立层叠上下文后，子元素的层级无法直接跨出去比较。',
  'section { isolation: isolate; }\nsection::after { content: "参照"; display: block; position: relative; width: 100px; background: coral; }\nspan { position: relative; top: 14px; background: skyblue; @demo}')
const anchor = scene('button a input div span aside dialog output', '一端是提供位置的锚点，另一端是 absolute 或 fixed 的浮层。锚点名用两个短横线开头。', '锚点需在可引用的作用域内。给旧浏览器保留普通定位的回退方案。', '<section><button>选座</button><aside>还剩 3 席</aside></section>',
  'button { margin: 40px; anchor-name: --seat; }\naside { position: absolute; position-anchor: --seat; position-area: bottom; position-try-fallbacks: flip-block, flip-inline; background: #2e83ea30; @demo}')
teach(position, anchor, 'anchor-name 命名锚点 --seat|给按钮起名，再让提示框通过 position-anchor 引用同名锚点。', 'button { margin: 40px; @demo}\naside { position: absolute; position-anchor: --seat; position-area: right; }')
teach(position, { ...anchor, tags: containers.split(' ') }, 'anchor-scope 锚点作用范围 --seat|写在各组共同祖先上。重复卡片使用同名锚点时可以隔离匹配。','section {@demo}\n' + anchor.style.replace('@demo',''))
teach(position, anchor, `
position-anchor 选择默认锚点 --seat|把浮层和名为 --seat 的按钮关联，再用 position-area 或 anchor() 选位置。
position-area 锚点周围的区域 right|让提示出现在右侧，改为 top 或 bottom 对照。
position-try 溢出回退简写 flip-block|底部容不下时在块轴翻转。可组合尝试顺序与候选位置。
position-try-fallbacks 备选位置列表 flip-block, flip-inline|先上下翻转再左右翻转，也可引用自定义 @position-try 规则。
position-try-order 候选位置优先级 most-height|按空间高度为候选区排序，需配合多个回退位置。
position-visibility 锚点可见性条件 anchors-visible|让浮层随锚点的可见性调整，滚动锚点出视口后观察。`)
export const sides: Record<string, string> = {
  '': '四边', top: '上', right: '右', bottom: '下', left: '左', block: '块轴两侧', inline: '行内轴两侧',
  'block-start': '块起点', 'block-end': '块终点', 'inline-start': '行内起点', 'inline-end': '行内终点',
}
const spacing = scene('article div p section li a img button input main header footer aside nav form ul span', '作用于普通盒子。行内非替换元素的上下外边距不改变行高。表格内部盒另有规则。', '块轴随行的堆叠方向，行内轴随文字方向。垂直书写或 RTL 时，逻辑起点可能不在左边或上边。', '<div>' + card + '</div>',
  'div { border: 1px dashed #74a0ca; }\narticle { background: #dbeafe; color: #18469b; border: 2px solid #3a72cd; @demo}')
for (const [side, label] of Object.entries(sides)) {
  const tail = side ? '-' + side : ''
  const note = !side ? '四值依次是上、右、下、左。双值时先上下再左右。' :
    ['inline','block'].includes(side) ? '双值先起点后终点，单值对两端生效。' :
    side.includes('-') ? '将容器改为 writing-mode: vertical-rl，观察映射。' : '这是物理方向，不随书写模式转向。'
  const value = side ? '22px' : '12px 24px 18px 8px'
  const add = (prefix: string, title: string, v: string, hint: string) => prefix + tail + ' ' + label + title + ' ' + v + '|' + hint + note
  teach('盒模型与尺寸', spacing, add('margin', '外边距', value, '在边框外留白。普通块的相邻垂直外边距可能折叠，可用负值。'))
  teach('盒模型与尺寸', { ...spacing, tags: [...spacing.tags, 'td','th'], scope: '给普通盒子或表格单元格添加内侧空间。百分比通常相对包含块的行内尺寸。' }, add('padding', '内边距', value, '在内容和边框间留白，背景通常延伸到这里。不可为负。'))
  teach(position, pos, !side || side.includes('inline') || side.includes('block') ? add('inset', '定位偏移', value, '设置相对包含块的偏移。') : side + ' ' + label + '侧偏移 ' + value + '|' + note)
  teach('滚动与吸附', target, add('scroll-margin', '吸附外扩', value, '扩展目标吸附区域，不改变真实外边距。'))
  teach('滚动与吸附', scroll, add('scroll-padding', '滚动内留白', value, '收窄理想可视区，常用于避开固定栏。'))
  teach('溢出与裁切', { ...box, scope: '在 overflow: clip 的盒子上调整裁切边界，裁切范围外的内容仍不可见。' },
    add('overflow-clip-margin', '裁切扩展', '10px', '允许内容越过裁切边界一小段。'), 'article { overflow: clip; height: 23px; outline: 1px dashed; @demo}')
}
const size = '盒模型与尺寸'
for (const [axis, label] of Object.entries({ width: '宽度', height: '高度', 'inline-size': '行内尺寸', 'block-size': '块尺寸', size: '宽高简写' })) {
  for (const [prefix, limit] of [['',''],['min-','最小'],['max-','最大']]) {
    const desc = prefix === 'min-' ? '设置尺寸下限，空间紧张时仍会保留。' : prefix ? '约束上限，若最小值更大则最小值优先。' : '定义期望尺寸，最终还要接受最小和最大尺寸限制。'
    teach(size, { ...box, scope: '用于块、行内块、替换元素和布局项。普通行内 span 不接受直接宽高，先改成 inline-block。', tip: '默认 content-box 只计算内容，border-box 包含内边距和边框。高度百分比通常要求包含块具有确定高度。' },
      prefix + axis + ' ' + limit + label + (axis === 'size' ? ' 160px 88px' : ' 112px') + '|' + desc + (axis.includes('-') ? '行内轴随文字前进方向，块轴与其垂直。' : '试用百分比对照固定像素。'),
      'article { ' + paint + ' box-sizing: border-box;' + (prefix ? ' width: ' + (prefix === 'min-' ? '72px; height: 60px;' : '228px; height: 152px;') : '') + ' @demo}')
  }
}
teach(size, box, `
box-sizing 尺寸计算边界 border-box|宽度包含内容、内边距和边框。换成 content-box，比较最终外框宽度。
aspect-ratio 首选宽高比 16 / 9|至少让一个尺寸为 auto。已给宽度时按比例推导高度，内容可能把盒子继续撑高。
min-intrinsic-sizing 内在最小尺寸策略 zero-if-scroll|调整滚动盒参与内在尺寸计算时的最小贡献。常用兼容处理是给布局项设 min-inline-size: 0。`,
  'article { width: 180px; border: 4px solid #3374ce; ' + paint + ' @demo}')
teach(size, scene('iframe', '给嵌入框架指定按内容计算尺寸的方向。', '内嵌页面需要满足安全和实现条件。离线预览只保留空框架。', '<iframe title="本地示意"></iframe>', 'iframe {@demo}'), 'frame-sizing 框架内容尺寸 content-height|尝试跟随内容高度。未实现时显式指定 iframe 的宽高。')
teach(size, { ...box, markup: '<div>' + card + '</div>' }, 'margin-trim 容器边缘外距裁剪 block|在父级消除贴近块首、块尾边界的子元素外边距，不影响中间间距。', 'div { border: 2px dashed; @demo}\narticle { margin-block: 24px; ' + paint + ' }')
const gap = scene(containers, '用于 grid、flex 和多栏布局。gap 作用于项目之间，不增加容器外沿的空白。', '行列方向跟随书写模式。flex 的换行方向也会影响哪一项控制行间距离。', tiles,
  tileStyle + 'section { display: grid; grid-template-columns: 1fr 1fr; @demo}')
teach('间距与分隔线', gap, `
gap 行距和列距 16px 8px|先行后列。一个值时两方向共用。容器边缘用 padding 单独控制。
row-gap 行间空隙 24px|增加相邻行的距离，保留原有列距。
column-gap 列间空隙 24px|增加相邻列的距离。多栏排版的 normal 通常有默认间距。`)
for (const axis of ['row-', 'column-', '']) {
  const name = axis + 'rule'
  const label = axis === 'row-' ? '行' : axis ? '列' : '双向'
  const style = tileStyle + 'section { display: grid; gap: 24px; grid-template-columns: 1fr 1fr; column-rule: 2px solid #3374ce; row-rule: 2px solid #3374ce; @demo}'
  const group = scene(containers, '为已有间隙画分隔线。列线可先在多栏中使用，Grid 和 Flex 的间隙装饰要单独检查支持。', '线画在间隙里，不会自动增大 gap。先设实线和足够间距，再比较端点与交点。', tiles, style)
  for (const [suffix, title, value, note] of [
    ['', '分隔线', '3px dashed #e05621', '组合宽度、样式与颜色。'],
    ['-style','线型','dashed','solid 为实线，dotted 为点线，none 隐藏线条。'],
    ['-color','线色','#db2777','只修改颜色，保留线型和宽度。'],
    ['-width','线宽','6px','用非负长度调整粗细，检查是否盖住内容。'],
    ['-break','交点断开方式','intersection','控制穿过交叉间隙时是否断开。'],
    ['-visibility-items','绘制范围','between','只在项目之间绘制，对比 all 与 around。'],
  ]) teach('间距与分隔线', group, name + suffix + ' ' + label + title + ' ' + value + '|' + note, name === 'column-rule' && !['-break','-visibility-items'].includes(suffix) ? 'section { columns: 2; column-gap: 28px; column-rule: 2px solid blue; @demo}\nb { display: block; height: 40px; }' : style)
  for (const part of ['', '-cap', '-junction']) for (const end of ['', '-start', '-end']) {
    if (!axis && part && end) continue
    const where = (part === '-cap' ? '外端' : part ? '交点' : '线段') + (end === '-start' ? '起点' : end ? '终点' : '两端')
    teach('间距与分隔线', group, name + '-inset' + part + end + ' ' + label + where + '内缩 6px|让' + label + '分隔线在' + where + '留出空白，试改为 0 对比连续性。')
  }
}
teach('间距与分隔线',gap,'rule-overlap 间隙交叉顺序 column-over-row|决定行列装饰线交叉时哪一条在上层。试试 row-over-column。',gap.style.replace('@demo','gap: 18px; row-rule: 4px solid coral; column-rule: 4px solid teal; @demo'))

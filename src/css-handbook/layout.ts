import { containers, flex, flexItem, grid, gridItem, scene, table, teach, tiles, tileStyle, paragraph } from './model'

const layout = '布局与对齐'
teach(layout, scene(containers + ' p button img table li', '决定元素如何参与外部布局，以及内部如何排列子项。大多数 HTML 元素都可使用。', 'none 移除整棵子树的布局，visibility: hidden 仍保留占位。contents 只去掉当前元素的主盒。', tiles, tileStyle + 'section { gap: 8px; @demo}'),
  'display 布局模式 flex|把 flex 改成 grid、block 或 inline-flex。比较三个子项的排列与容器自身占据的宽度。')
teach(layout, flex, `
justify-content 主轴空间分配 space-between|首尾贴边，剩余空间平分在项目之间。试试 center 与 space-evenly。在网格中控制整组列。
align-items 交叉轴对齐 center|flex 控制单行里的子项，grid 控制各区域内的块轴对齐。换成 stretch 看自动高度的元素如何伸展。
reading-flow 阅读与焦点流向 flex-visual|指定辅助技术和键盘顺序导航的读取方式。DOM 仍应保留合理的阅读顺序。`)
teach(layout, flex, 'align-content 多行整体对齐 space-around|wrap 产生多行后，比较 center 和 stretch。单行 nowrap 弹性容器不生效。也用于网格和块容器。',
  tileStyle + 'section { display: flex; flex-wrap: wrap; height: 180px; @demo}\nb { flex-basis: 35%; }')
teach(layout, flexItem, `
align-self 单项交叉轴对齐 flex-end|覆盖父级的 align-items，auto 通常跟随父级。也用于网格项。
order 视觉排序 -1|数值越小越靠前，相同值按文档顺序。也用于 Grid。视觉排序本身不重排键盘焦点。`)
teach(layout, flexItem, 'reading-order 阅读顺序分组 -1|在父级启用 reading-flow 后，小值组优先。换成含链接的子项测试 Tab 顺序。',tileStyle + 'section { display: flex; reading-flow: flex-visual; }\nb:nth-child(2) {@demo}')
teach(layout, grid, `
justify-items 单元格内行向对齐 end|设置每个网格项的默认行内轴位置。它不会分配弹性行的主轴空间。
place-items 两轴项目对齐 center start|先写 align-items，再写 justify-items。仅写 center 可两轴居中。
place-content 两轴轨道对齐 center space-evenly|依次设置 align-content 与 justify-content。轨道尺寸要小于容器。`,
  tileStyle + 'section { display: grid; height: 160px; grid-template-columns: repeat(2, 38%); grid-auto-rows: 52px; @demo}')
teach(layout, gridItem, `
justify-self 单项行内轴对齐 center|覆盖 justify-items。弹性行中若想把某一项推到末端可用 margin-inline-start: auto。
place-self 单项双轴对齐 end center|按 align-self、justify-self 的顺序设置。试用 start 或 stretch。`)
teach('Flex 弹性布局', flex, `
flex-direction 主轴方向 column|row 随行内方向排列，column 随块方向。加 -reverse 会颠倒视觉顺序。
flex-flow 方向与换行 column wrap|依次指定方向与换行。纵向换列需要限制容器高度。`)
teach('Flex 弹性布局', flex, `
flex-wrap 换行方式 wrap|改成 nowrap 观察压缩，wrap-reverse 会翻转换行的堆叠方向。
flex-line-count 弹性行数量 2|草案中的行数控制。配合允许换行的布局，不支持时回退至普通 flex-wrap。`,
  tileStyle + 'b { flex-basis: 40%; }\nsection { display: flex; flex-wrap: wrap; gap: 6px; @demo}')
teach('Flex 弹性布局', flexItem, `
flex 伸展、收缩与基准尺寸 1 1 0|依次是 grow、shrink 和 basis。B 会占满其余空间，改为 0 0 80px 让它保持固定宽度。
flex-grow 伸展权重 2|扣除基础尺寸后按权重瓜分剩余空间。其他两项默认权重为零，可给所有 b 加 flex-grow: 1。
flex-basis 主轴初始尺寸 45%|auto 参考主轴尺寸或内容。明确的 basis 通常优先于同轴的 width 或 height。`)
teach('Flex 弹性布局', flexItem, 'flex-shrink 收缩权重 3|按收缩因子与基础尺寸的乘积承担缺口。改为 0 观察 B 是否还会缩小。',
  tileStyle + 'section { display: flex; }\nb { flex-basis: 50%; min-width: 0; }\nb:nth-child(2) {@demo}')
const grids = 'Grid 网格布局'
teach(grids, grid, `
grid 网格综合简写 auto-flow 56px / 1fr 2fr|斜杠前描述行，后描述列。auto-flow 在哪一侧就在哪一轴自动生成轨道。会重置未写的隐式网格设置。
grid-template 显式行列模板 60px 45px / 1fr 2fr|前面两行高度，后面两列宽度。与 grid 的区别是保留自动轨道配置。
grid-template-columns 显式列宽 repeat(2, minmax(0, 1fr))|定义两个等宽列。fr 分配扣除间距后的空间，最小值 0 允许长内容所在的列缩小。改为 80px 1fr 对照。
grid-template-rows 显式行高 48px 76px auto|先分配两行固定高度，最后一行按内容与剩余空间调整。
grid-auto-rows 隐式行高 minmax(52px, auto)|没有写入模板的行至少 52px，内容多时仍能撑高。`)
teach(grids, grid, 'grid-template-areas 命名区域 "lead lead" "left right"|每行一个字符串，各行列数相同。同名格子必须连成矩形，点号表示空格。',
  tileStyle + 'section { display: grid; gap: 6px; @demo}\nb:first-child { grid-area: lead; }\nb:nth-child(2) { grid-area: left; }\nb:last-child { grid-area: right; }')
teach(grids, grid, `
grid-auto-columns 隐式列宽 26%|项目按列放入没有显式定义的列。试用 60px 或 max-content。
grid-auto-flow 自动放置方向 column|row 先填行，column 先填列。dense 会回填空洞，可能改变视觉阅读顺序。`,
  tileStyle + 'section { display: grid; grid-auto-flow: column; grid-template-rows: repeat(2, 64px); gap: 6px; @demo}')
teach(grids, gridItem, `
grid-area 区域或四条网格线 1 / 2 / 3 / 4|依次为行起点、列起点、行终点、列终点。也可填模板中的区域名。
grid-column 列范围 1 / -1|从首线延伸到显式网格最后一线。试 2 / span 2 从第二列起横跨两列。
grid-column-start 起始列线 2|控制行内轴的起点。负数从显式网格末端倒数。
grid-column-end 结束列线 span 2|相对开始线跨两列，也能指定线号。
grid-row 行范围 1 / 3|从第一条行线延伸到第三条，覆盖前两行。
grid-row-start 起始行线 2|把项目放在第二行起点，列仍可自动选择。
grid-row-end 结束行线 span 2|从开始线沿块方向跨两行。`)
teach(grids, grid, `
fit-tolerance 瀑布流高度容差 16px|轨道长度相近时允许优先沿阅读方向选轨，减小数值会偏向更短的轨道。
align-tracks 瀑布流块轴轨道对齐 center|早期 masonry 方案的块方向对齐，普通网格使用 align-content。
justify-tracks 瀑布流行内轴轨道对齐 center|早期 masonry 方案的行内方向对齐，普通网格使用 justify-content。
masonry-auto-flow 旧版瀑布流放置 pack|早期按空余空间填充的写法，普通网格从 grid-auto-flow 开始。`,
  tileStyle + 'section { display: grid; grid-template-columns: 1fr 1fr; display: grid-lanes; @demo}')
teach('表格', table, `
border-collapse 边框合并 collapse|collapse 让相邻单元格共用一条边，separate 让各自绘制。
border-spacing 单元格间距 12px 6px|先水平再垂直。只在 separate 模式下工作。
table-layout 列宽算法 fixed|表格已有明确宽度时按列定义与首行分配列宽。auto 还会参考后续行内容。
empty-cells 空单元格边框 hide|隐藏空单元格的边框与背景，观察右下角。`)
teach('表格', { ...table, tags: ['caption','table'], scope: '控制 caption 表题所在的一侧，可在 table 设置并让标题继承。' }, 'caption-side 表格标题位置 bottom|改为 top 让表题回到表格上方。')
teach('多栏与分页', paragraph, `
columns 栏宽与栏数简写 7em 2|同时指定理想宽度和最大栏数，空间放不下时会减少列数。
column-count 分栏数量 2|把段落分成两栏，观察文字从第一栏末尾流向第二栏顶部。
column-width 理想栏宽 7em|按可用宽度计算能放几栏，真实栏宽可能更大。
column-height 理想栏高 7em|控制一组栏的高度，用多段长内容观察换栏。
column-wrap 多栏换行 wrap|当栏在行内方向放不下时，让后续列移到新的一行。
column-fill 分栏填充 auto|在有限高度内先填满一栏再继续，balance 尝试均衡每栏内容。`, 'p { columns: 2; max-height: 10em; @demo}')
teach('多栏与分页', { ...paragraph, tags: ['h1','h2','p','figure','div','section'], markup: '<section><h2>海边散步</h2>' + paragraph.markup + '</section>' }, 'column-span 跨越分栏 all|给分栏容器中的标题设置 all，让它在两栏上方占满可用宽度。', 'section { columns: 2; }\nh2 {@demo}')

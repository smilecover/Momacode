import metadata from './properties.json'
import type { CssCheck } from '../course'

export interface Facts {
  status: string
  applies?: string
  syntax?: string
  initial?: string
  inherit?: string
  alias?: string
  source?: string
  children?: string[]
  browsers?: string[]
}
export const facts: Record<string, Facts> = metadata
export interface Scene {
  tags: string[]
  scope: string
  tip: string
  markup: string
  style: string
}

export function scene(tags: string, scope: string, tip: string, markup: string, style: string): Scene {
  return { tags: tags.split(' '), scope, tip, markup, style }
}
export interface Topic {
  name: string
  title: string
  value: string
  note: string
  category: string
  demo: Scene
}
export const topics = new Map<string, Topic>()
// One declaration per line: property, Chinese title, complete CSS value, optional teaching note.
export function teach(category: string, demo: Scene, rows: string, style?: string) {
  for (const row of rows.trim().split('\n')) {
    const [text, note = ''] = row.trim().split('|')
    const [name, title, ...words] = text.split(' ')
    if (!name || !title || !words.length || topics.has(name)) throw Error('Invalid CSS lesson: ' + row)
    topics.set(name, { name, title, value: words.join(' '), note, category,
      demo: style ? { ...demo, style } : demo })
  }
}
export function example(item: Topic) {
  const name = item.name === '--*' ? '--accent' : item.name
  const declaration = name + ': ' + item.value + ';'
  // Only format our fixed teaching templates. Learner edits are stored verbatim.
  const [prefix, suffix] = item.demo.style.split('@demo')
  const open = prefix.lastIndexOf('{')
  const selector = prefix.slice(Math.max(prefix.lastIndexOf('}'),prefix.lastIndexOf('{',open-1))+1,open).trim()
  const before = prefix.slice(open+1).split(';').map(s=>s.trim())
    .filter(s=>s && s.split(':')[0].trim() !== name)
  const code = prefix.slice(0,open+1) + '\n  ' + [...before.map(s=>s+';'),declaration].join('\n  ') + '\n' + suffix
  const checks: CssCheck[] = [[selector, name, '']]
  return { declaration, code, id: 'property-' + item.name, css: { markup: item.demo.markup, checks } }
}

export const boxTags = 'div section article main aside header footer nav form figure blockquote fieldset details dialog ul ol li h1 h2 p button a span img input textarea'
export const textTags = 'p span h1 h2 h3 h4 h5 h6 a label button div article strong b em i small code pre li td th blockquote figcaption summary input textarea'
export const card = '<article>海岸书屋<br>第 07 期 · 海岛</article>'
export const paint = 'background: #dbeafe; color: #18469b; padding: 14px;'
export const box = scene(boxTags, '适用于生成盒子的元素。行内文字需要稳定的矩形区域时，先设为 inline-block。', '用开发者工具检查最终生效的声明。后写的简写可能重置前面设置的子属性。', card, 'article { ' + paint + ' @demo}')
export const text = scene(textTags, '作用于文字所在的元素。对一整段排版可选 p，对其中的几个字可用 span。', '用中英文和数字对照。字体缺少字形或特性时会回退，浏览器接受声明也可能看不到差别。',
  '<p lang="en">Hello, Ocean! 012345 fi<br>潮汐日记 · 字里行间</p>', 'p { font-size: 22px; @demo}')
export const prose = '<p lang="en">海边的书屋 Oceanography   2026.\nA wonderfully blue afternoon.\n岛屿、潮汐与海鸟，沿着灯塔出发。</p>'
export const paragraph = scene('p div article section h1 h2 li blockquote pre td th figcaption label', '设置在容纳文字行的块容器上。span 默认只是行内片段，可改成块或行内块后比较。', '缩小预览区观察折行。只有一行短文字时，部分排版选项没有可见差异。', prose, 'p { max-width: 15em; background: #4787ef19; @demo}')
export const tiles = '<section>\n  <b>A</b>\n  <b>B</b>\n  <b>C</b>\n</section>'
export const tileStyle = 'b { background: #dbeafe; color: #164998; padding: 8px; border-radius: 6px; text-align: center; }\nb:nth-child(2) { background: #99f6e4; }\n'
export const containers = 'section div main nav ul ol form article aside header footer figure fieldset li a span'
export const children = 'b div article li img a button p span section aside label input figure header footer'
export const grid = scene(containers, '写在网格容器上。display 设为 grid 或 inline-grid，直接子元素会进入网格。', '显式轨道由模板定义，超出的项目会创建隐式轨道。留意子项最小内容宽度。', tiles,
  tileStyle + 'section { display: grid; gap: 8px; @demo}')
export const gridItem = scene(children, '写在网格项目上，通常是 grid 容器的直接子元素。这里选择中间的 B。', '网格线从 1 开始，结束线本身不占一格。用 span 指定跨越的轨道数。', tiles,
  tileStyle + 'section { display: grid; grid-template: repeat(3, 52px) / repeat(3, 1fr); gap: 6px; }\nb:nth-child(2) {@demo}')
export const flex = scene(containers, '设在弹性容器上，先启用 display: flex 或 inline-flex。默认主轴沿行内方向。', '主轴取决于 flex-direction，交叉轴与它垂直。容器要有剩余空间才容易看出对齐效果。', tiles,
  tileStyle + 'section { display: flex; gap: 6px; min-height: 120px; @demo}')
export const flexItem = scene(children, '设在 flex 容器的直接子元素上。例子选中 B，A 和 C 用来做对照。', '分配自由空间之前先计算项目的基础尺寸。长文本撑开项目时可试 min-width: 0。', tiles,
  tileStyle + 'section { display: flex; gap: 6px; min-height: 100px; }\nb:nth-child(2) {@demo}')
export const scroll = scene('div section article aside main ul ol pre nav textarea html body', '设在滚动容器上。限制高度或宽度，并让内容溢出。根元素 html 可控制视口滚动。', '在预览框内滚动测试。系统自动隐藏滚动条时，滚动后才能看到部分变化。',
  '<div><p>01 潮汐</p><p>02 海鸟</p><p>03 灯塔</p><p>04 沙滩</p></div>',
  'p { height: 94px; background: #4485e421; margin-bottom: 6px; scroll-snap-align: start; }\ndiv { height: 145px; overflow: auto; scroll-snap-type: y mandatory; @demo}')
export const target = scene('p section article li div figure img h2 a', '设在滚动区内需要停靠或定位的目标上。父级负责提供滚动范围。', '上下滚动后松手。对照父容器的 scroll-padding 与子项的 scroll-margin，两者可以叠加。', scroll.markup,
  'div { height: 140px; overflow: auto; scroll-snap-type: y mandatory; }\np { height: 106px; background: #3882fe20; margin-bottom: 6px; scroll-snap-align: start; }\np:nth-child(2) { background: #12b98142; @demo}')
export const input = scene('input textarea select button', '用于表单控件。不同 type 的原生绘制方式不同，示例里可直接点击或输入。', '操作系统主题可能覆盖外观。保持键盘焦点可见，并提供与控件关联的名称。',
  '<label>读者昵称 <input value="小满"></label>', 'input { padding: 6px; max-width: 90%; @demo}')
export const picture = '<img alt="海上日出" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'80\'%3E%3Cpath fill=\'%230e7490\' d=\'M0 0h160v80H0z\'/%3E%3Ccircle cx=\'110\' cy=\'36\' r=\'22\' fill=\'%23ffcb66\'/%3E%3Cpath fill=\'%232563eb\' d=\'M0 48h160v32H0z\'/%3E%3C/svg%3E">'
export const media = scene('img video canvas input object', '用于有实际内容的替换元素，如 img、video 的画面或 type=image 的 input。', '元素盒与原图比例不同才容易看出缩放或裁切。背景图应改用 background-size 和 background-position。', picture, 'img { width: 148px; height: 148px; background: #dbeafe; object-fit: cover; @demo}')
export const table = scene('table', '作用于 table 或 display: table 生成的表格。单元格的边框和表格边框是两层。', '合并边框后相邻边框按冲突规则取舍，border-spacing 和 empty-cells 依赖分离模式。',
  '<table><caption>书目</caption>\n<tr><th>书名</th><th>页数</th></tr>\n<tr><td>海岛图鉴</td><td></td></tr></table>',
  'th, td { border: 2px solid #5481dd; padding: 5px; }\ntable { width: 100%; border-collapse: separate; @demo}')
export const list = scene('ul ol li summary menu', '用于生成列表标记的元素，常写在 ul、ol 上让 li 继承，也可直接设在 li 上。', '将 li 改为普通 block 会移除默认标记。外置标记需要在行首留出空间。',
  '<ol><li>海风</li><li>月光</li><li>星河</li></ol>', 'ol {@demo}')

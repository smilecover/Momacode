import { box, media, paint, scene, teach, text } from './model'
import { sides } from './box'

const borders = '边框与圆角'
const line = { ...box, tags: [...box.tags, 'td','th','table'], tip: '边框样式默认是 none，单独设置宽度或颜色看不到线。圆角不会自动裁切子内容，必要时再设 overflow。' }
const style = 'article { ' + paint + ' border: 3px solid #3374ce; @demo}'
for (const [side, name] of Object.entries(sides)) {
  const prefix = 'border' + (side ? '-' + side : '')
  const where = side.includes('block') || side.includes('inline') ? '逻辑方向会随书写模式或行文方向改变。' : side ? '物理边固定在屏幕对应方向。' : '四值时依次设置上、右、下、左。'
  for (const [suffix,title,value,hint] of [
    ['','边框','4px dashed #ea580c','组合线宽、样式和颜色。省略的子项恢复初始值。'],
    ['-width','边线宽度','8px','使用非负长度或 thin、medium、thick。'],
    ['-style','边线样式','dotted','试用 solid、dashed 与 double，比较实线、虚线和双线。'],
    ['-color','边线颜色','#ea580c','改成 currentColor 跟随文字颜色。'],
    ['-clip','边线裁切','12px 20px 12px','用长度序列分段裁切边线。'],
  ]) teach(borders, line, prefix + suffix + ' ' + name + title + ' ' + value + '|' + hint + (side || !['','-clip'].includes(suffix) ? where : '改用对应的单边属性可只处理某一条边。'), style)
}
const corners = { ...sides, 'top-left':'左上','top-right':'右上','bottom-left':'左下','bottom-right':'右下',
  'start-start':'块首行首','start-end':'块首行尾','end-start':'块尾行首','end-end':'块尾行尾' }
for (const [side, name] of Object.entries(corners)) {
  if (side === 'block' || side === 'inline') continue
  const dir = side ? '-' + side : ''
  const note = side.includes('start') || side.includes('end') ? '逻辑角先看块方向，再看行内方向。' : '增大半径时，浏览器会限制相邻角的总长度。'
  teach(borders, line, 'border' + dir + '-radius ' + name + '圆角半径 24px|让' + name + '边角变圆。正方形设 50% 可得到圆形。' + note, style)
  teach(borders, line, 'corner' + dir + '-shape ' + name + '边角形状 bevel|把圆角换成斜切角，也可试 scoop、squircle。半径为零时形状不可见。' + note, style.replace('@demo','border-radius: 24px; @demo'))
  teach(borders, line, 'corner' + dir + ' ' + name + '形状与半径 bevel 20px|在同一条声明里给' + name + '指定形状与半径，原有圆角设置可能被重置。' + note, style)
}
teach(borders, line, `
border-limit 边框绘制区间 corners 16px|尝试只显示角附近的边框，对比 sides 或 all。
border-boundary 圆形屏幕边界 display|适配圆形显示器时让边界参照显示区域，普通矩形窗口通常看不到差异。
border-shape 自定义边框轮廓 inset(4px round 24px)|用基础形状定义外轮廓，配合第二个形状可分别描述内外边界。`, style)
const masks = '蒙版与裁切'
for (const [name,title] of [['border-image','边框图'],['mask-border','边框蒙版']]) {
  const base = 'article { border: 14px solid #3374ce; ' + paint + ' ' + name + ': linear-gradient(45deg, #1a75ee, #fc0) 25% fill; @demo}'
  for (const [tail,desc,val,hint] of [
    ['','简写','linear-gradient(45deg, teal, coral) 24% fill / 12px','组合图片、切片和绘制宽度，fill 保留中间区域。'],
    ['-source','来源','linear-gradient(45deg, #186ad7, transparent)','指定渐变或图像，不能只写文件名。'],
    ['-slice','九宫格切片','32% fill','从源图四边向内划分九块，百分比相对源图尺寸。'],
    ['-width','绘制宽度','18px','数值可作为边框宽度的倍数，长度直接指定绘制尺寸。'],
    ['-outset','外扩量','6px','向边框外绘制，不改变普通流中的占位。'],
    ['-repeat','重复策略','round','比较 stretch 拉伸、repeat 平铺与 round 调整为整数份。'],
  ]) teach(name === 'border-image' ? borders : masks, line, name + tail + ' ' + title + desc + ' ' + val + '|' + hint, base)
  if (name === 'mask-border') teach(masks, line, 'mask-border-mode 边框蒙版通道 luminance|亮度模式根据明暗计算透出程度，alpha 只看透明度。', base)
}
const effects = '颜色与合成'
teach(effects, { ...text, tags: [...text.tags,'body','html','svg','section','main','nav','footer','header','select','option'], tip: '检查文字与背景的明暗对比。链接和控件可能有浏览器自带颜色，想跟随父级可显式写 inherit。' }, 'color 文字前景色 #2563eb|接受颜色名、十六进制、rgb()、oklch() 等。试改成 tomato 并观察由 currentColor 绘制的下边框。','p { border-bottom: 3px solid currentColor; @demo}')
teach(effects, box, `
opacity 整体不透明度 0.55|0 完全透明，1 完全不透明，子项一起合成。只想淡化底色请用带透明度的背景色。透明元素仍可能响应点击。
filter 元素滤镜 blur(1px) saturate(1.5)|按书写顺序处理整个元素和子树。替换为 grayscale(1) 观察去色。
forced-color-adjust 强制颜色适配 auto|让浏览器为高对比模式替换颜色。除非能保证等价可读性，否则保留 auto。
print-color-adjust 打印颜色策略 exact|向打印引擎请求保留背景等设计。打印偏好仍能覆盖，需在打印预览检查。
dynamic-range-limit 高动态范围上限 standard|限制 HDR 内容的亮度表现。需要相应的内容和显示硬件。
box-shadow 盒子阴影 3px 8px 14px 2px #18385c42|依次为水平偏移、垂直偏移、模糊、扩散、颜色。加 inset 变内阴影，逗号可分隔多层。`)
teach(effects, box, `
box-shadow-color 阴影颜色 #e6416570|只调整阴影着色，色值最后两位是透明通道。
box-shadow-offset 阴影偏移 8px 10px|先水平再垂直，试负值让阴影移向左上。
box-shadow-position 阴影内外 inset|inset 在盒内绘制，outset 在盒外绘制。
box-shadow-blur 阴影模糊 14px|增加非负模糊半径使边缘柔和。
box-shadow-spread 阴影扩散 6px|先扩大阴影轮廓再模糊。可用负长度收缩。`, 'article { ' + paint + ' box-shadow: 3px 6px 8px #14648b80; @demo}')
teach(effects, { ...box, markup: '<div><article>透过玻璃看海</article></div>' }, `
backdrop-filter 背景滤镜 blur(5px)|过滤元素背后的像素，给自身留半透明背景。换成 filter 对比文字是否也模糊。
mix-blend-mode 前景混合 multiply|将元素与背后颜色混合。screen 通常提亮，multiply 通常压暗。
isolation 隔离混合 isolate|建立独立层叠上下文，限制混合对子树外背景的影响。给子元素加 mix-blend-mode 对照。`,
  'div { background: repeating-linear-gradient(60deg,#4f9de5 0 14px,#eac482 14px 28px); padding: 16px; }\narticle { padding: 18px; background: #fff6; color: #152f51; @demo}')
const bg = '背景与图像'
const background = { ...box, tags: [...box.tags, 'body','html','table','td','th','tr','code','pre'], tip: '背景层从前向后排列，第一张在最上面。background 简写会重置未写的子项，底色只能放在最后一层。' }
teach(bg, background, `
background 背景简写 linear-gradient(120deg, #cffafe, #93c5fd) center / cover no-repeat|在位置之后用斜杠引出尺寸，最后控制重复。试改成单一颜色。
background-color 背景色 rgb(34 197 94 / 35%)|只改变底色，文字仍然不透明。底色在所有背景图片下方。
background-image 背景图像 linear-gradient(120deg, #a7f3d0, #93c5fd)|渐变也属于图像。可用逗号并列多层。承载内容的图片优先用带 alt 的 img。
background-blend-mode 背景层混合 multiply|让多层图像彼此并与底色混合。改为 normal 对比。`)
teach(bg, background, `
background-origin 背景定位起点 content-box|决定定位区域。换成 border-box 或 padding-box，观察小色块的起点。
background-clip 背景绘制范围 content-box|只绘到内容区。试 padding-box 与 border-box 比较内边距和边框是否着色。
background-position 背景位置 right 8px bottom 8px|从右下边缘各留 8px。使用百分比时要扣除图片本身尺寸。
background-size 背景尺寸 70% 60%|双值依次为宽高。cover 铺满可能裁切，contain 保留全图可能留空。
background-attachment 背景滚动方式 fixed|比较随页面的 scroll、随内部内容的 local 和相对视口的 fixed。需要可滚动内容。
background-repeat 背景平铺 repeat-x|沿水平方向重复，试 no-repeat、round、space。`, 'article { border: 5px dashed #3b82f6; padding: 24px; background: linear-gradient(45deg,#60a5fa,#a7f3d0) 0 0 / 42px 40px no-repeat; @demo}')
for (const [axis,label] of Object.entries({x:'水平',y:'垂直',block:'块轴',inline:'行内轴'})) {
  teach(bg, background, 'background-position-' + axis + ' ' + label + '背景位置 80%|在' + label + '上移动这一层，剩余距离等于定位区尺寸减去图像尺寸。', 'article { background: linear-gradient(teal,skyblue) 0 0 / 32px 32px no-repeat; padding: 22px; @demo}')
  teach(bg, background, 'background-repeat-' + axis + ' ' + label + '平铺 round|沿' + label + '缩放到恰好重复整数次。不能识别时用 background-repeat 双值。', 'article { background: linear-gradient(teal,skyblue) 0 0 / 32px 32px no-repeat; padding: 22px; @demo}')
}
teach(bg, media, `
object-fit 替换内容缩放 contain|保持原比例并完整显示。改成 cover 看左右裁切，再试 fill 拉伸或 none 保持原始大小。不会改变 img 自身的宽高。
object-position 内容对齐位置 right center|在 cover 剪裁中保留画面右侧。改成 left center，比较太阳的位置。
object-view-box 内容取景框 inset(0 0 0 50%)|先取原图的右半边，再由 object-fit 决定如何缩放。`)
teach(bg, { ...media, tags: ['img','picture','canvas','video','div','body'], scope: '用于图像的渲染。picture 选源后样式一般写在其中的 img，背景图片可在宿主元素上设置相关属性。' }, `
image-orientation 图像方向 from-image|依文件方向信息翻转或旋转。示例 SVG 没有 EXIF 信息，可在项目中换成手机照片检查。
image-rendering 图像缩放采样 pixelated|放大像素图时保留硬边缘。矢量图和原尺寸图通常看不出取样差别。
image-resolution 图像密度 2dppx|控制栅格图像的固有分辨率。显式宽高会掩盖固有尺寸的变化。
image-animation 动图播放策略 paused|尝试暂停动画图片，静态图不会动。实际验证需使用多帧图像。
link-parameters 外部资源参数 param(--ink: #2563eb)|给支持参数的资源传值，需要接收方使用相应的参数。普通图片不会响应。`)
teach(masks, box, `
clip-path 裁切轮廓 polygon(0 0,100% 0,84% 100%,0 100%)|按顶点绘制四边形，框外不显示。改为 circle(40%)，原本布局尺寸仍保留。
mask 蒙版简写 linear-gradient(to right, black, transparent)|用渐变让元素从左向右消失。默认渐变看透明度，纯黑并不意味着隐藏。`)
teach(masks, { ...box, scope:'旧版 clip 作用于绝对或固定定位的元素。新项目优先使用 clip-path。' }, 'clip 旧矩形裁切 rect(0, 100px, 60px, 0)|依次是上右下左四条边相对左上角的坐标。', 'article { position: absolute; ' + paint + ' @demo}')
teach(masks, box, `
mask-image 蒙版图像 radial-gradient(black, transparent)|把渐变的透明通道作为可见度，中心可见而边缘消失。
mask-mode 蒙版通道 luminance|根据亮度判定可见度。改为 alpha 会按透明度处理。
mask-clip 蒙版裁切边界 content-box|让蒙版只作用在内容盒，比较 padding-box。
mask-origin 蒙版定位区域 content-box|决定蒙版图像计算位置和尺寸的参考盒。
mask-position 蒙版位置 right center|在选定区域右侧绘制，改为 left 比较显示区域。
mask-repeat 蒙版平铺 repeat-x|只沿横向重复蒙版，需先让图像小于盒子。
mask-size 蒙版尺寸 85% 100%|按定位区域调整图层宽高，配合 no-repeat 检查边缘。`, 'article { ' + paint + ' mask: linear-gradient(90deg, black, white, transparent) left / 60% 100% no-repeat; @demo}')
teach(masks, box, 'mask-composite 蒙版图层合成 exclude|保留两层不重叠的部分。换成 intersect 看交集，add 看并集。', 'article { ' + paint + ' mask-image: linear-gradient(90deg, black 65%, transparent 65%), linear-gradient(black 50%, transparent 50%); @demo}')
teach('轮廓与焦点', scene('button a input textarea select summary div span', '作用于元素外轮廓。常用于 :focus-visible 的键盘焦点指示，不占据盒模型空间。', '不要直接移除焦点提示。轮廓可能被祖先的 overflow 裁掉，建议用 Tab 键确认可见。', '<button>加入书架</button>', 'button { padding: 8px; margin: 8px; outline: 3px solid #2563eb; @demo}'), `
outline 轮廓简写 3px dashed #2563eb|组合宽度、线型和颜色。对照 border 检查周围元素是否移动。
outline-width 轮廓宽度 5px|使用非负长度调整线宽，先确保线型可见。
outline-style 轮廓线型 dotted|比较点状、虚线和 solid 实线。
outline-color 轮廓颜色 #db2777|选择与按钮及页面都能区分的颜色。
outline-offset 轮廓偏移 5px|正值向外移，负值让轮廓进入元素内部。`)

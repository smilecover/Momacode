import { scene, teach } from './model'

const svg = 'SVG 绘图'
const shapes = 'path rect circle ellipse polygon polyline line text svg g'
function vector(tags: string, target: string, element: string, base = '') {
  return scene(tags, '用于 SVG 中的 ' + target + '。将图形放在带 viewBox 的 svg 内，再从 CSS 选择对应节点。', 'SVG 的用户坐标会随 viewBox 缩放。同名的 CSS 声明通常会覆盖普通展示属性。查看 HTML 可找到图形坐标和引用 id。',
    '<svg viewBox="0 0 220 120" width="100%">\n' + element + '\n</svg>', target + ' { ' + base + ' @demo}')
}
const path = vector(shapes,'path','<path d="M22 96 L85 18 L180 92 L100 76" />','fill: #bae6fd; stroke: #1363d8; stroke-width: 6px; stroke-dasharray: 16 4;')
teach(svg,path,`
fill 填充画笔 #fbbf24|给封闭区域着色，开放路径填充时会隐式闭合。none 只保留描边。
fill-opacity 填充不透明度 0.35|只改变内部填色，描边透明度独立控制。
fill-rule 填充判断 evenodd|按射线交点奇偶判定内部。用重叠或嵌套子路径对比 nonzero。
stroke 描边画笔 #ef4444|沿轮廓画线，可用 currentColor 继承文字颜色。none 关闭描边。
stroke-width 描边粗细 10px|改变轮廓宽度。过粗会超出 viewBox，记得给边缘留空间。
stroke-dasharray 虚线节奏 16 6 3 6|交替指定实线与空白段长。奇数个值会重复一遍组成偶数序列。
stroke-dashoffset 虚线起点偏移 12px|平移虚线序列。配合等长的 dasharray 和关键帧可模拟描线。
stroke-opacity 描边不透明度 0.4|只淡化线条，内部填充保持原样。
stroke-linecap 线段端帽 round|开放端点和虚线端点使用圆头。比较 butt 与 square。
stroke-linejoin 折角连接 round|在路径转折点画圆角。对比 bevel 的削角与 miter 的尖角。
stroke-miterlimit 尖角长度上限 1|使用 miter 时限制过长的尖端，超过阈值会改用回退连接。
stroke-align 描边相对轮廓 inset|尝试将线宽约束到轮廓内部，比较 outset。
stroke-alignment 描边内外对齐 inner|另一份 SVG 草案中的内部描边写法，与 stroke-align 可用词不同。
stroke-dash-corner 顶点虚线长度 6px|在折点增加指定长度的实线段，避免拐角落在空段。
stroke-dashcorner 旧式顶点虚线 6px|旧 SVG 草案让每个角上出现一段实线的拼写。
stroke-dash-justify 虚线长度调整 stretch gaps|通过拉长间隔让虚线图案完整填满一段路径。
stroke-dashadjust 旧式虚线拟合 compress dashes|压缩实线段来匹配路径总长。
paint-order 填充描边顺序 stroke fill|先画外轮廓，再用填充覆盖内半边，文字描边也适用。
path-length 路径长度基准 100px|为沿路径的距离运算提供参考长度，区分 SVG 的 pathLength 数值属性。
vector-effect 图形缩放效果 non-scaling-stroke|缩放画面时尽量保持描边粗细固定。调整预览宽度对比。
shape-rendering 几何图形渲染 crispEdges|偏好清晰的硬边，改为 geometricPrecision 比较斜边抗锯齿。
color-interpolation 颜色插值空间 linearRGB|控制颜色过渡和合成使用的颜色空间，渐变中更明显。
color-rendering 色彩渲染偏好 optimizeQuality|提示引擎优先颜色质量，实现可以忽略。
buffered-rendering 绘制缓存提示 static|旧版 SVG 的静态缓存提示，不能用来保证性能。`)
teach(svg,{...path,tags:['path']},'d 路径数据 path("M 20 90 Q 100 0 190 90")|M 移动画笔，Q 依次给出二次曲线控制点和终点。对照原本的折线。')
for (const [key,label] of [['stroke','描边'],['fill','填充']]) {
  for (const [tail,title,value,note] of [
    ['color','底色','#f97316','设置颜色层，注意同名简写会重置相关分量。'],
    ['break','跨片段绘制','clone','在每个分片上独立绘制，单个图形看不到跨片段差异。'],
    ['image','图像画笔','linear-gradient(blue, cyan)','把图像作为绘制来源，依赖草案中的多层绘制。'],
    ['origin','定位参考盒','fill-box','选择计算图案原点的参考边界，比较 stroke-box。'],
    ['position','图像位置','center','调整图案相对绘制区域的位置。'],
    ['repeat','重复策略','no-repeat','关闭图像平铺，搭配较小图案观察边缘。'],
    ['size','图像尺寸','50% 50%','让单层图案占参考区域的一半宽高。'],
  ]) teach(svg,path,key + '-' + tail + ' ' + label + title + ' ' + value + '|' + note,
    path.style.replace('@demo',key + '-image: linear-gradient(blue, cyan); @demo'))
}
teach(svg, vector('circle ellipse','circle','<circle cx="74" cy="60" r="34" fill="#3996ec"/>'),`
cx 圆心水平坐标 130px|向右移动圆心，保持半径不变。
cy 圆心垂直坐标 82px|SVG 默认原点在左上，增大 y 会往下移动。`)
teach(svg, vector('circle','circle','<circle cx="110" cy="60" r="24" fill="#3996ec"/>'),'r 圆半径 48px|以圆心为基准改变半径。零值不画圆，不能用负值。')
teach(svg, vector('rect ellipse','rect','<rect x="40" y="20" width="140" height="80" rx="5" ry="5" fill="#3996ec"/>'),`
rx 水平半径 32px|调整矩形圆角的水平分量，在 ellipse 上控制水平半轴。
ry 垂直半径 28px|调整矩形圆角的垂直分量，在 ellipse 上控制垂直半轴。`)
teach(svg,vector('rect svg image foreignObject','rect','<rect width="94" height="64" fill="#3996ec"/>'),`
x 图形水平位置 78px|将矩形起点沿水平轴平移。HTML 盒子的定位可用 left 或 inset。
y 图形垂直位置 38px|设置矩形起点的纵坐标。与 transform 平移可以叠加。`)
teach(svg, vector('text tspan textPath','text','<text x="110" y="60" fill="#3784ed">潮汐 ABC</text>'),`
text-anchor 文本锚点 middle|让文字中心对准 x 坐标，比较 start 与 end。
glyph-orientation-vertical 旧竖排字形旋转 90deg|早期 SVG 竖排字形方向，现代排版使用 writing-mode 和 text-orientation。`)
const marks = vector('path line polygon polyline','polyline','<defs><marker id="dot" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5"><circle cx="4" cy="4" r="3" fill="coral"/></marker></defs>\n<polyline points="20,88 100,25 190,82" fill="none" stroke="teal" stroke-width="3"/>')
for(const [name,label] of Object.entries({ marker:'所有顶点','marker-start':'起点','marker-mid':'中间顶点','marker-end':'终点' }))
  teach(svg,marks,name + ' ' + label + '标记 url(#dot)|在 defs 中定义 marker，用片段地址复用它。例子在折线的' + label + '放置一个圆点。')
teach(svg,vector('stop','stop:last-child','<defs><linearGradient id="sun"><stop stop-color="teal"/><stop offset="1" stop-color="gold"/></linearGradient></defs><rect width="220" height="120" fill="url(#sun)"/>'),`
stop-color 渐变色标颜色 coral|选择最后一个 stop 改变渐变的终点颜色，位置仍由 offset 控制。
stop-opacity 渐变色标透明度 0.2|只调整最后一个色标，使渐变尾端渐隐。`)
teach(svg,vector('mask','mask','<mask id="m"><rect width="120" height="90" fill="#555"/></mask><rect width="220" height="120" fill="teal" mask="url(#m)"/>'),'mask-type 蒙版解释模式 alpha|写在 mask 资源上，alpha 只使用透明度，luminance 还叠加亮度。')
teach(svg,vector('path polygon text','clipPath path','<clipPath id="c"><path d="M0 0h200v110H0z M40 20h100v64H40z"/></clipPath><rect width="220" height="120" clip-path="url(#c)" fill="teal"/>'),'clip-rule 裁切路径内外规则 evenodd|写在 clipPath 里面的图形上，奇偶规则能让嵌套路径产生镂空。')
const filter = (tag:string, node:string) => vector(tag,tag,'<defs><filter id="fx">' + node + '</filter></defs><circle cx="100" cy="60" r="45" fill="teal" filter="url(#fx)"/>')
teach(svg, filter('feFlood','<feFlood flood-color="teal"/>'),`
flood-color 滤镜填充色 coral|为 feFlood 生成的矩形像素层染色，也可在 feDropShadow 设阴影色。
flood-opacity 滤镜填充透明度 0.4|调整生成层的透明度，不修改原始元素。`)
teach(svg,filter('feDiffuseLighting','<feDiffuseLighting in="SourceAlpha"><feDistantLight elevation="45"/></feDiffuseLighting>'),'lighting-color 光照颜色 orange|指定滤镜光源颜色，也用于 feSpecularLighting。')
teach(svg,filter('feGaussianBlur','<feGaussianBlur stdDeviation="6"/>'),'color-interpolation-filters 滤镜插值空间 sRGB|滤镜操作中在 sRGB 和 linearRGB 间切换，多种颜色混合时差别更明显。')
teach('数学排版',scene('math mrow mi mn mfrac msup','适用于 MathML 的公式与子表达式。在 math 中用 mfrac 放分数，msup 放上标。','数学排版依赖字库与浏览器的 MathML 支持，普通段落上看不出变化。','<math><mfrac><msup><mi>x</mi><mn>2</mn></msup><mi>y</mi></mfrac></math>','math { font-size: 40px; @demo}'),`
math-depth 公式嵌套深度 2|控制数学层级，配合 font-size: math 决定嵌套时的字号。
math-shift 数学上标位移 compact|选择紧凑的上标位置，比较 normal。
math-style 数学排版模式 compact|使用紧凑布局，适合行内公式。normal 更接近独立公式排版。`)

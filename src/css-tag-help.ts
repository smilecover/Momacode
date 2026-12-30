// HTML metadata and source nodes often do not own the box a learner wants to style.
const redirect: Record<string, [string,string]> = {
  head:['body','head 保存元信息。页面整体样式通常写给 body 或 html。'],
  title:['body','浏览器标签页标题由浏览器绘制。页面可见标题可用 h1。'],
  base:['a','base 改变地址解析，链接的外观写给 a。'],
  link:['body','link 可引入样式文件。用文件中的选择器设置页面元素。'],
  meta:['html','meta 本身没有页面盒子。配色可在 html 上声明 color-scheme。'],
  style:['body','style 中写 CSS，外观取决于规则匹配的页面元素。'],
  script:['body','script 负责脚本逻辑。样式应写给它创建或更新的 DOM 元素。'],
  template:['div','template 内容插入页面后才参与布局。请为实际渲染的子元素设置样式。'],
  source:['img','source 只负责选源。图片样式写给 img，音视频样式写给 audio 或 video。'],
  track:['video','track 提供字幕数据。视频使用 video，字幕样式需用 video::cue 允许的属性。'],
  map:['img','图像地图定义热区。宽高和缩放通常设置在使用该地图的 img 上。'],
  area:['img','area 的命中范围由 shape 和 coords 决定。显示图像的是 img。'],
  datalist:['input','候选列表通常由浏览器绘制，可为通过 list 关联的 input 设置外观。'],
  wbr:['p','wbr 只标记允许换行的位置。换行与断词规则设置在文字容器上。'],
  noscript:['div','只在禁用脚本时考虑其后备内容。可给其中实际显示的容器设置样式。'],
  picture:['img','picture 负责选源。缩放和裁切写在内部的 img 上。'],
}
export const guidance: Record<string,string> = {
  span:'默认是非替换行内元素。需要设置宽高时先改为 inline-block。',
  a:'链接默认按行内内容排版。制作按钮式链接时可用 inline-flex，并保留键盘焦点提示。',
  img:'宽高控制图像盒，object-fit 与 object-position 控制盒内画面。img 通常不能当作子项容器。',
  input:'type 会改变适用范围。accent-color 常用于勾选框与滑块，caret-color 用于可编辑文本，object-fit 只对图片型输入有意义。',
  select:'原生下拉面板可能由系统绘制，尤其在手机上。先测试控件本身的边框与尺寸。',
  option:'原生选项能否改变字体和背景取决于系统与浏览器。',
  optgroup:'系统选择器可能限制选项组的文字颜色和字体。',
  selectedcontent:'仅在支持自定义选择器的环境中显示已选项副本。选项弹层和触发按钮需分别设置样式。',
  tr:'表格行的背景可能被单元格覆盖。边距与内距通常应改在 td 或 th 上。',
  td:'普通表格单元格用 vertical-align 处理垂直对齐。改 display 会改变表格布局。',
  table:'表格本身、单元格和表题有各自的适用条件，先确认是合并还是分离边框。',
  col:'列主要接受宽度、背景、折叠可见性和合并模式的边框。单元格文字对齐请直接选择 td 或 th。',
  colgroup:'列组可参与列宽、背景与合并边框绘制。文字样式请写在实际单元格上。',
  br:'br 只产生强制换行。调整行距通常应给段落设置 line-height。',
  svg:'svg 管理视口与继承。单独改变轮廓、半径或文字时选择 path、circle、text 等图形节点。',
  audio:'只有提供 controls 等可见界面时才有播放器外观，内部控件由平台绘制。',
  slot:'默认通常是 display: contents。实际分配的内容可在影子树内用 ::slotted() 选择。',
  ruby:'基础文字写在 ruby 中，注音文字写在 rt 中。默认显示角色决定注音属性是否有效。',
}
export function cssForHtml(id:string) {
  const key = id.startsWith('h-input-') ? 'input' : id.slice(2)
  if (!/^[a-z][a-z0-9]*$/.test(key) || ['global','legacy','aria','popover','tabindex'].includes(key)) return
  const [tag,note] = redirect[key] ?? [key,guidance[key]]
  return { href: '#css/tags/@' + tag, tag, note }
}

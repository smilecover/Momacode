import { chapter, type CssCheck, type Lesson } from './course'

function lesson(
  title: string, minutes: number, explanation: string, detail: string, pitfall: string,
  markup: string, code: string, task: string, edit: [string, string], checks: CssCheck[],
  question: string, options: [string, string, string], answer: number, reason: string,
): Omit<Lesson, 'id' | 'chapter' | 'number'> {
  const solution = code.replace(edit[0], () => edit[1])
  return { title, minutes, explanation, task, code, question, options, answer, reason,
    css: { markup, detail, pitfall, solution, checks } }
}

const invitation = `<article class="card">
  <small>周末活动 · 第 01 期</small>
  <h1>海风读书会</h1>
  <p>在海边读一本喜欢的书。</p>
</article>`
const tiles = `<div class="shelf">
  <div>诗歌</div>
  <div>旅行</div>
  <div>小说</div>
</div>`
const tileStyle = `.shelf > div {
  padding: 10px 14px;
  border-radius: 10px;
  background: #dbeafe;
  color: #1e40af;
  text-align: center;
}
.shelf > div:nth-child(2) {
  background: #dcfce7;
  color: #166534;
}
.shelf > div:nth-child(3) {
  background: #ede9fe;
  color: #6b21a8;
}`
const schedule = `<section class="program">
  <h2>海风读书会</h2>
  <div>14:00 · 签到</div>
  <div>14:30 · 共读</div>
  <div>15:30 · 交流</div>
</section>`
const programStyle = `.program > * {
  margin: 0;
  padding: 8px;
  border-radius: 8px;
  color: #28477c;
  background: #e3edff;
}
.program > h2 {
  font-size: 16px;
  color: white;
  background: #4565db;
}`
const signup = `<article class="event">
  <div>
    <small>周六 14:00 · 海岸书屋</small>
    <h2>海风读书会</h2>
    <p>带上一本你想分享的书。</p>
  </div>
  <button type="button">预约座位</button>
</article>`
const eventStyle = `.event {
  --accent: #365bd8;
  padding: 18px;
  border-radius: 18px;
  color: #1c315e;
  background: linear-gradient(110deg, #e0f3ff, #eeeaff);
}
.event small { color: var(--accent); }
.event p { font-size: 14px; }
.event button {
  background: var(--accent);
  color: white;
  font-weight: 600;
  border: 0;
  border-radius: 12px;
  padding: 10px 16px;
}`

export const cssChapters = [
  chapter(1, '选择器与层叠', '学会写规则，找准要改变的元素', [
    lesson(
      '第一条 CSS 规则', 8,
      'HTML 描述内容，CSS 负责它的外观。h1 选中一级标题，花括号里写声明。每条声明用冒号连接属性和值，用分号分隔多条声明。',
      '在自己的网页中，把 <link rel="stylesheet" href="style.css"> 放进 head。本课已连接好样式表。点「查看 HTML」看结构，再修改 color，观察标题和正文的区别。',
      '属性名要用英文。十六进制颜色前别漏掉 #，无效的声明会被浏览器忽略。',
      invitation,
      `.card {
  padding: 18px;
  border-radius: 16px;
  background: #eaf2ff;
  color: #415371;
}

h1 {
  color: #475569;
}`,
      '只把 h1 的文字改成蓝色 #2563eb，保留正文原来的颜色。',
      ['#475569', '#2563eb'],
      [['h1', 'color', 'rgb(37, 99, 235)'], ['p', 'color', 'rgb(65, 83, 113)']],
      '哪条规则会改变所有一级标题的文字颜色？',
      ['.h1 { color: blue; }', 'h1 { color: blue; }', 'h1 { background: blue; }'], 1,
      'h1 按标签名匹配元素，color 控制文字的前景色。',
    ),
    lesson(
      '用类名区分同类元素', 8,
      '两个 p 标签承担不同角色时，可以给它们不同的 class。选择器 .date 只匹配类名列表中含有 date 的元素。一个类名可以重复使用。',
      '同一元素可以写 class="note date"。要同时满足两个类名，用 .note.date。中间加空格会变成在前一元素内部寻找后代。',
      '在 HTML 的 class 属性里只写类名，点号属于样式表里的选择器。',
      `<p class="note">带上一本你想分享的书。</p>
<p class="note date">周六 14:00 · 海岸书屋</p>`,
      `.note {
  padding: 8px;
  font-weight: 400;
}

.date {
  /* 在这里添加声明 */
}`,
      '给 .date 添加 font-weight: 700，让时间加粗，第一段保持 400。',
      ['/* 在这里添加声明 */', 'font-weight: 700;'],
      [['.date', 'font-weight', '700'], ['.note:first-child', 'font-weight', '400']],
      '如何选中同时有 note 和 date 两个类的元素？',
      ['.note.date', '.note .date', '.note, .date'], 0,
      '两个类选择器紧挨着写，表示条件要在同一个元素上成立。',
    ),
    lesson(
      '后代与直接子元素', 9,
      '空格表示任意深度的后代。写 .list p 时，列表里的所有段落都会被选中，包括嵌在 section 里的段落。',
      '大于号 > 只向下走一层。对照 HTML，从目标元素往上找父元素，判断它们是否直接相邻，再选择组合方式。',
      '不要仅凭屏幕上的缩进猜层级，视觉位置可以被 CSS 改变。',
      `<div class="list">
  <p>本周书单</p>
  <section><p>《海边的信》</p></section>
</div>`,
      `.list { color: #475569; }
.list p {
  padding: 8px;
  color: #2563eb;
  background: #eaf2ff;
}`,
      '把空格改成直接子元素组合符。只有「本周书单」保留蓝字和底色。',
      ['.list p', '.list > p'],
      [['.list > p', 'color', 'rgb(37, 99, 235)'], ['section p', 'color', 'rgb(71, 85, 105)'], ['section p', 'background-color', 'rgba(0, 0, 0, 0)']],
      '要选中 article 内任意深度的 p，该用哪一个？',
      ['article > p', 'article.p', 'article p'], 2,
      '空格连接祖先和后代，中间可以隔着多层其他元素。',
    ),
    lesson(
      '分组与属性选择器', 9,
      '逗号能让多个选择器共享声明。属性选择器 [data-state="open"] 会匹配拥有这个属性和值的元素，适合给不同状态加样式。',
      '先看单个状态的结果，再把另一个条件用逗号接在后面。只写 [data-state] 会选中所有带该属性的元素，不区分具体值。',
      '每个逗号后面都是独立的选择器。如果要限定在某个容器里，记得为每一项加上范围。',
      `<p data-state="open">上午场 · 可预约</p>
<p data-state="extra">加开场 · 可预约</p>
<p data-state="full">下午场 · 已满</p>`,
      `p { padding: 6px; font-weight: 400; }
[data-state="open"] {
  font-weight: 700;
  color: #087b60;
}`,
      '用逗号把 extra 状态加进规则，让前两场都加粗，已满场保持常规字重。',
      ['[data-state="open"]', `[data-state="open"],
[data-state="extra"]`],
      [['p:first-child', 'font-weight', '700'], ['p:nth-child(2)', 'font-weight', '700'], ['p:last-of-type', 'font-weight', '400']],
      '哪个选择器能匹配所有带 disabled 属性的按钮？',
      ['button.disabled', 'button[disabled]', 'button > disabled'], 1,
      '方括号检查属性是否存在，也能进一步限定属性值。',
    ),
    lesson(
      '伪类与元素顺序', 9,
      '伪类描述元素所处的状态或位置。:first-child 选第一个子元素，:nth-child(2) 选同一父元素下排在第二位的元素。',
      '把数字换成 even 或 odd 就能选中偶数位或奇数位。也可以写 3n 选中第 3、6、9 项，给长列表安排阅读节奏。',
      '计数从 1 开始，其他标签的兄弟元素也占位置。空白文本和注释不参与计数。',
      `<ol>
  <li>签到</li>
  <li>共读</li>
  <li>分享</li>
  <li>合影</li>
</ol>`,
      `ol { margin: 0; }
li { padding: 3px 8px; }
li:nth-child(1) {
  background: #dbeafe;
  color: #1e40af;
}`,
      '把高亮改为偶数项，让第二项和第四项有浅蓝底，第一项和第三项无底色。',
      ['nth-child(1)', 'nth-child(even)'],
      [['li:nth-child(1)', 'background-color', 'rgba(0, 0, 0, 0)'], ['li:nth-child(2)', 'background-color', 'rgb(219, 234, 254)'], ['li:nth-child(3)', 'background-color', 'rgba(0, 0, 0, 0)'], ['li:nth-child(4)', 'background-color', 'rgb(219, 234, 254)']],
      '要给第 3、6、9 项加样式，括号中应该填什么？',
      ['3n', 'n+3', 'odd'], 0,
      '3n 按 3 的倍数取位置。n+3 则从第三项开始连续匹配。',
    ),
    lesson(
      '继承、优先级与顺序', 11,
      'color 通常会从父元素继承。子元素一旦有自己的有效颜色声明，就会使用自己的颜色。padding 等布局属性默认不会继承。',
      '同来源、同层的普通规则发生冲突时，先比较选择器优先级。一个类比单个标签更具体，优先级相同再看先后顺序。写 inherit 可以明确取父元素的计算值。',
      '盲目把规则挪到文件末尾未必有效。先找出实际选中目标元素的那条声明。',
      `<article>
  <h2 class="title">海风读书会</h2>
  <p>周末在书屋相见。</p>
</article>`,
      `article { color: #2563eb; }
.title { color: #db2777; }
h2 { color: #475569; }`,
      '把 .title 中的颜色值换成 inherit。让标题跟随 article 的蓝色，保留最后的 h2 规则。',
      ['#db2777', 'inherit'],
      [['h2', 'color', 'rgb(37, 99, 235)'], ['p', 'color', 'rgb(37, 99, 235)']],
      '初始示例中，为什么后写的 h2 不能把标题变灰？',
      ['颜色不能继承', '标题默认是粉色', '.title 的优先级更高'], 2,
      '在这里，类选择器先于类型选择器胜出。只有其他条件相同时才靠书写顺序决定。',
    ),
  ]),
  chapter(2, '配色与文字排版', '用颜色、字号和留白建立层次', [
    lesson(
      '像素、em 与 rem', 9,
      'px 是 CSS 像素。rem 以根元素的字号为基准。这里根字号是 16px，所以 1.5rem 等于 24px。即使标题放进小字号容器，换算基准仍然一致。',
      '给 font-size 设置 em 时，它以父元素字号换算。先试 1.5em 看父级的 12px 如何影响标题，再换回 rem。其他属性上的 em 通常取元素自身的字号。',
      '根字号可以被页面或用户设置改变。别在所有页面都假设 1rem 一定等于 16px。',
      invitation,
      `.card { font-size: 12px; }
h1 {
  font-size: 1.5em;
  color: #4370e0;
}`,
      '把标题字号从 1.5em 改为 1.5rem，使它在当前页面显示为 24px。',
      ['1.5em', '1.5rem'],
      [['h1', 'font-size', '24px']],
      '根字号为 20px 时，2rem 等于多少？',
      ['32px', '40px', '20px'], 1,
      'rem 跟随根字号，2 乘以 20px 得到 40px。',
    ),
    lesson(
      '行高与字距', 8,
      'font-size 决定字的尺寸，line-height 影响每一行占用的高度。无单位行高是一个倍数，用它乘以字号，就能预估多行段落的高度。',
      'letter-spacing 调整字符间距。标题可以稍微拉开，正文则要保留自然节奏。先改变行高，再读一次整段，比较上下行是否容易混淆。',
      '写成 1.75px 会把行高压到不足两个像素。希望它随字号变化时，直接写数字。',
      `<h2>写给海边的信</h2>
<p>潮水漫过礁石的时候，翻开书的第一页。<br>在喜欢的句子旁边，画一枚小小的星。<br>下一次见面，再把这段故事讲给大家。</p>`,
      `h2 { letter-spacing: 0.1em; }
p {
  font-size: 16px;
  line-height: 1.1;
}`,
      '把正文 line-height 调到 1.75，得到 28px 的行高。',
      ['1.1', '1.75'],
      [['p', 'line-height', '28px']],
      '字号 20px、无单位行高 1.5，行高是多少？',
      ['21.5px', '15px', '30px'], 2,
      '无单位的行高是字号的倍数，20 × 1.5 等于 30。',
    ),
    lesson(
      '前景色与透明背景', 9,
      'color 设置文字前景色，background-color 填充元素的背景。rgb() 的前三个数字分别控制红、绿、蓝，斜线后的百分比表示颜色的不透明度。',
      '让背景半透明时，直接给背景颜色加透明度。试着把 20% 改成 60%，观察底色增强时，文字能否保持清晰。',
      'opacity 会连同子元素一起淡化。只想改变背景时，别把整个容器的 opacity 调低。',
      `<div class="paper">
  <p>本周主题 · 城市与海</p>
</div>`,
      `.paper {
  padding: 14px;
  background: #f4f8ff;
}
p {
  padding: 12px;
  color: #173365;
  background-color: rgb(37 99 235 / 100%);
}`,
      '把蓝色背景的不透明度改成 20%，文字和段落本身保持不透明。',
      ['100%', '20%'],
      [['p', 'background-color', 'rgba(37, 99, 235, 0.2)'], ['p', 'opacity', '1']],
      '怎样只让背景透出下层图案？',
      ['使用带透明度的背景色', '设置容器 opacity: 0.2', '减小 font-weight'], 0,
      '背景色的透明度只作用于该颜色，文字可以保持原有清晰度。',
    ),
    lesson(
      '绘制线性渐变', 9,
      'linear-gradient() 生成一张渐变图像。用 background-image 放在纯色背景上方。第一个参数可以用 to right 表示从左往右，也能用角度控制方向。',
      '后面依次写颜色和可选的位置。给两种颜色都标 50% 会产生一道清晰的分界线。去掉位置，浏览器就会在起点与终点之间平滑过渡。',
      '渐变属于图像，写进只接受颜色的 background-color 会被忽略。',
      invitation,
      `.card {
  padding: 18px;
  color: #1e3a67;
  border-radius: 18px;
  background-color: #dbeafe;
  background-image: none;
}`,
      '把 none 换成向右的线性渐变，从 #dbeafe 过渡到 #fce7f3。',
      ['none', 'linear-gradient(to right, #dbeafe, #fce7f3)'],
      [['.card', 'background-image', 'linear-gradient(to right, rgb(219, 234, 254), rgb(252, 231, 243))']],
      '哪个属性可以直接接受 linear-gradient()？',
      ['color', 'background-image', 'border-color'], 1,
      '渐变函数产生图像，可以作为背景图叠在底色之上。',
    ),
    lesson(
      '圆角与卡片阴影', 9,
      'border-radius 控制边角弧度。一个值作用于四角，四个值则从左上角开始按顺时针排列。短标签可以用很大的半径做成胶囊形。',
      'box-shadow 的前两项是水平和垂直偏移，接下来是模糊半径和可选的扩散半径。减少阴影颜色的不透明度，能让边缘更柔和。',
      '阴影不会撑开布局。相邻卡片还需要另外留间距，否则阴影可能互相覆盖。',
      invitation,
      `.card {
  padding: 14px 18px;
  color: #243a65;
  background: white;
  border-radius: 0;
  box-shadow: none;
}`,
      '给卡片加 16px 圆角和 0 6px 14px #dbeafe 的浅蓝阴影。',
      [`0;
  box-shadow: none`, `16px;
  box-shadow: 0 6px 14px #dbeafe`],
      [['.card', 'border-radius', '16px'], ['.card', 'box-shadow', 'rgb(219, 234, 254) 0px 6px 14px 0px']],
      '阴影 0 6px 14px 中，6px 控制什么？',
      ['模糊半径', '向右偏移', '向下偏移'], 2,
      '第一个数管水平方向，第二个数为正时阴影向下偏移。',
    ),
    lesson(
      '用 CSS 变量统一主题', 10,
      '自定义属性以两个短横线开头。用 var(--accent) 引用主题色，标题和边框就能从同一处取得颜色。变量也可以存间距、字号等值。',
      '把变量放在 :root 可以供整页使用，放在 .card 上则只影响该卡片和继承它的后代。var(--accent, blue) 在变量缺失时提供备用值。',
      '自定义属性名区分大小写。--Accent 和 --accent 会被当作两个不同的名字。',
      invitation,
      `.card {
  --accent: #db2777;
  padding: 8px 14px;
  border-left: 5px solid var(--accent);
}
h1 { color: var(--accent); }`,
      '只修改 --accent，让标题和左边框同时变成 #2563eb。',
      ['#db2777', '#2563eb'],
      [['.card', '--accent', '#2563eb'], ['.card', 'border-left-color', 'rgb(37, 99, 235)'], ['h1', 'color', 'rgb(37, 99, 235)']],
      '怎样引用已经定义的 --space？',
      ['var(--space)', 'space()', '$space'], 0,
      'var() 读取当前元素能获取的自定义属性，包含继承来的值。',
    ),
  ]),
  chapter(3, '盒模型与定位', '理清尺寸、间距和元素的位置', [
    lesson(
      '读懂盒模型', 8,
      '把每个元素想成一个盒子。从里往外依次是内容、内边距 padding、边框 border 和外边距 margin。示例中蓝色区域一直延伸到边框内侧。',
      'padding 增加文字与边框的距离，元素背景也会覆盖这片区域。试着从 0 开始加大它，观察边框怎样随内容一起向外扩展。',
      '把内边距写给外层容器，会移动整张卡片。先确认要增加哪两条边之间的距离。',
      '<div class="ticket">入场券 · 01</div>',
      `.ticket {
  width: 150px;
  background: #e0edff;
  color: #1e40af;
  border: 2px dashed #6191f3;
  padding: 0;
}`,
      '让入场券的文字四周都有 16px 的内边距。',
      ['padding: 0', 'padding: 16px'],
      [['.ticket', 'padding-top', '16px'], ['.ticket', 'padding-right', '16px'], ['.ticket', 'padding-bottom', '16px'], ['.ticket', 'padding-left', '16px']],
      '哪一层位于内容和边框之间？',
      ['margin', 'outline', 'padding'], 2,
      'padding 位于边框之内，margin 留在边框之外。',
    ),
    lesson(
      '外边距与水平居中', 9,
      '普通块元素默认占据整行可用宽度。先让元素比容器窄，再将左右外边距设为 auto，浏览器会平分剩余的横向空间。',
      'margin 写两个值时，第一个控制上下，第二个控制左右。写四个值时从上边开始按顺时针分配。观察上下留白与左右居中的变化。',
      '普通文档流里相邻块的上下外边距可能合并。两个正外边距合并后，间隔通常取较大的那一个。',
      `<div class="frame">
  <p>海风书签</p>
</div>`,
      `.frame { border: 1px dashed #8399bb; }
p {
  width: 140px;
  margin: 0;
  padding: 8px;
  background: #dae8ff;
  color: #244796;
  text-align: center;
}`,
      '使用两个值设置 p 的 margin，上下 16px，左右 auto，让书签居中。',
      ['margin: 0', 'margin: 16px auto'],
      [['p', 'margin-top', '16px'], ['p', 'margin-bottom', '16px'], ['p', 'margin-left', '55px', 300], ['p', 'margin-right', '55px', 300], ['p', 'margin-left', '205px', 600], ['p', 'margin-right', '205px', 600]],
      '已指定宽度的普通块如何在足够宽的父容器中水平居中？',
      ['margin: 0 auto', 'text-align: center', 'padding: auto'], 0,
      '左右自动外边距分配多出的空间。text-align 主要控制盒子内部的行内内容。',
    ),
    lesson(
      '让宽度包含边框', 9,
      '在 content-box 模式下，width 只指定内容宽度。下面的盒子写了 100% 宽度，左右再加 16px 内边距和 2px 边框，实际就多了 36px。',
      '改用 box-sizing: border-box 后，声明宽度会包含内边距和边框。外层的虚线用来标记可用范围，对齐边缘就能看出差别。',
      'border-box 仍然不包含 margin。给满宽盒子额外添加左右外边距也可能让它溢出。',
      `<div class="frame">
  <div class="box">本周推荐 · 远行</div>
</div>`,
      `.frame {
  width: 210px;
  outline: 2px dashed #f97316;
}
.box {
  box-sizing: content-box;
  width: 100%;
  padding: 16px;
  border: 2px solid #2563eb;
  background: #2563eb18;
}`,
      '只修改 box-sizing，让蓝框恰好落在 210px 的虚线范围内。',
      ['content-box', 'border-box'],
      [['.box', 'box-sizing', 'border-box'], ['.box', 'width', '210px']],
      'border-box 宽 200px，左右各有 10px 内边距和 2px 边框，内容宽多少？',
      ['200px', '176px', '180px'], 1,
      '200 减去两侧共 20px 的内边距和 4px 的边框，剩下 176px。',
    ),
    lesson(
      '内容溢出与滚动', 8,
      '内容比盒子高时，默认可能继续绘制到边框之外。先用 max-height 限制列表高度，再用 overflow-y 决定多出的纵向内容如何处理。',
      'auto 只在需要时提供滚动。把指针移到书单上滚动，看看能否读到最后一项。删掉几条内容后，列表仍能随内容变矮。',
      'hidden 会裁掉超出部分，用户无法靠普通滚动看到后面的书名。重要信息要留下可用的访问方式。',
      `<div class="books" tabindex="0">
  <p>01 · 海风来信</p>
  <p>02 · 春日清单</p>
  <p>03 · 远方灯塔</p>
  <p>04 · 旧日唱片</p>
  <p>05 · 岛上花园</p>
</div>`,
      `.books {
  max-height: 84px;
  overflow-y: hidden;
  padding: 6px 12px;
  border: 1px solid #91b7ff;
  border-radius: 12px;
}
p { line-height: 28px; }`,
      '让书单只在内容过高时纵向滚动，试着滚到「岛上花园」。',
      ['hidden', 'auto'],
      [['.books', 'overflow-y', 'auto'], ['.books', 'max-height', '84px']],
      '需要时才显示纵向滚动机制，该用哪个值？',
      ['visible', 'auto', 'hidden'], 1,
      'auto 会根据溢出情况决定是否允许滚动，滚动条的外观由系统决定。',
    ),
    lesson(
      '给卡片固定角标', 10,
      '默认的 static 元素按正常文档流排列。relative 保留原有位置，还能给内部的绝对定位元素建立定位参照。',
      '角标使用 position: absolute 后脱离普通文档流。这里它会寻找最近的已定位祖先，再根据 top 和 right 靠近该祖先的右上角。',
      '缺少定位参照时，角标可能跑到整个预览窗口的角落。给角标留出空位，避免盖住正文。',
      `<article class="card">
  <h2>海风读书会</h2>
  <span>新</span>
  <p>周六下午两点</p>
</article>`,
      `.card {
  position: static;
  width: 190px;
  padding: 16px;
  background: #e8efff;
  color: #243a65;
  border-radius: 14px;
}
span {
  position: absolute;
  top: 8px;
  right: 10px;
  padding: 2px 9px;
  border-radius: 20px;
  background: #db2777;
  color: white;
}`,
      '把 .card 设为相对定位，让「新」回到卡片右上角。',
      ['static', 'relative'],
      [['.card', 'position', 'relative'], ['span', 'position', 'absolute']],
      '示例中哪个元素脱离了普通文档流？',
      ['.card', 'h2', 'span'], 2,
      '角标使用了绝对定位，卡片仍然保留自己原本占用的空间。',
    ),
    lesson(
      '叠放顺序 z-index', 10,
      '两个元素重叠时，需要决定谁在前面。这里的两张书签都是绝对定位的兄弟元素，处在相同的层叠上下文里。较大的 z-index 会排在较小的值前面。',
      '试着给两张书签相同的层级。这种情况下，后出现在 HTML 中的书签会盖在前面。修改层级可以改变遮挡关系，同时保留它们的位置。',
      '不同父级可能各自形成层叠上下文，子元素的高层级不会自动越过父级的限制。',
      `<div class="pile">
  <div class="blue">海</div>
  <div class="rose">花</div>
</div>`,
      `.pile { position: relative; }
.pile > div {
  position: absolute;
  padding: 24px 48px;
  border-radius: 12px;
  color: white;
}
.blue { background: #2563eb; z-index: 0; }
.rose {
  left: 68px;
  top: 32px;
  background: #db2777;
  z-index: 1;
}`,
      '把蓝色书签的 z-index 改为 2，让它压在粉色书签上面。',
      ['z-index: 0', 'z-index: 2'],
      [['.blue', 'z-index', '2'], ['.rose', 'z-index', '1']],
      '同一层叠上下文里，这两个定位元素哪一个在前？',
      ['z-index 更大的元素', '宽度更大的元素', '永远是后写的元素'], 0,
      '先比较这两个定位兄弟元素的层级，同一层级再看绘制顺序。',
    ),
  ]),
  chapter(4, 'Flex 弹性布局', '控制方向、对齐和剩余空间', [
    lesson(
      '开启 Flexbox', 8,
      '导航栏、标签组和操作按钮常常沿一个方向排列。把 display: flex 写在它们共同的父元素上，这个父元素就变成弹性容器。',
      '容器的直接子元素会成为弹性项目。这里默认从左向右排列，每个项目先按自身内容分配空间。试着切回 block，比较同一组标签的排布。',
      '只给单个标签设 flex，改变的是标签内部的布局。要控制三个标签之间的关系，请找到共同的父元素。',
      tiles,
      `.shelf {
  display: block;
  gap: 10px;
}

${tileStyle}`,
      '把 .shelf 变成弹性容器，让三个分类横向排列。',
      ['block', 'flex'],
      [['.shelf', 'display', 'flex']],
      '哪几个元素会直接成为 .shelf 的弹性项目？',
      ['页面内所有 div', '.shelf 自身', '.shelf 的三个直接子元素'], 2,
      '弹性布局直接管理容器的子元素。更深层的元素还可以建立自己的布局。',
    ),
    lesson(
      '主轴与排列方向', 8,
      'flex-direction 设置主轴方向。这里使用中文横排，row 沿水平方向排列，column 则让项目从上到下排列。与主轴垂直的方向叫交叉轴。',
      '试试 row-reverse 和 column-reverse，观察起点和终点怎样交换。再回到 column，看看原来的横向间距如何变成纵向间距。',
      '视觉顺序改变后，键盘焦点和朗读顺序通常仍跟随文档。请先保证 HTML 自身的阅读顺序合理。',
      tiles,
      `.shelf {
  display: flex;
  flex-direction: row;
  gap: 6px;
  align-items: flex-start;
}

${tileStyle}
.shelf > div { padding-block: 4px; }`,
      '不调整 HTML 顺序，把三个分类从上到下排成一列。',
      ['row;', 'column;'],
      [['.shelf', 'flex-direction', 'column'], ['.shelf', 'display', 'flex']],
      '横排页面中，column 的主轴沿哪个方向？',
      ['从上到下', '从左到右', '从右到左'], 0,
      'column 的主轴沿块方向展开，在本例中就是从上到下。',
    ),
    lesson(
      '分配主轴空间', 9,
      '项目占满自身需要的宽度以后，容器里可能还有空白。justify-content 决定怎样沿主轴分配这部分剩余空间。',
      'center 把一组项目放在中间。space-between 让首尾贴边，平分中间的空白。space-evenly 会把两端留白也纳入等分。',
      '如果项目已经占满容器，就没有多余空间可分。先缩短文字或增大预览宽度，再比较不同值。',
      tiles,
      `.shelf {
  display: flex;
  justify-content: flex-start;
  border: 1px dashed #90a9d8;
}

${tileStyle}`,
      '让首尾标签贴近虚线框两端，剩下的空间只分到标签之间。',
      ['flex-start', 'space-between'],
      [['.shelf', 'justify-content', 'space-between'], ['.shelf', 'display', 'flex']],
      '主轴两端和项目之间都需要等量留白，用哪个值？',
      ['space-between', 'space-evenly', 'center'], 1,
      'space-evenly 把首尾的间隔和中间的间隔同等对待。',
    ),
    lesson(
      '交叉轴居中', 9,
      'align-items 管理一行内项目的交叉轴对齐。这里主轴是水平方向，容器高度是 120px，因此可以清楚看到垂直位置的差异。',
      '对比 flex-start、center、flex-end，再给第二个项目写 align-self: flex-end。单个项目就能覆盖容器为它设置的默认对齐方式。',
      '切换到 column 后，交叉轴也会换方向。在选择属性前先确定主轴。',
      tiles,
      `.shelf {
  display: flex;
  height: 120px;
  gap: 8px;
  justify-content: center;
  align-items: flex-start;
  border: 1px dashed #90a9d8;
}

${tileStyle}`,
      '保留水平方向的居中，让三个标签在 120px 高的框里也垂直居中。',
      ['flex-start', 'center'],
      [['.shelf', 'align-items', 'center'], ['.shelf', 'justify-content', 'center']],
      '要让第二项单独靠交叉轴末端，应给它设置什么？',
      ['justify-content: end', 'align-self: flex-end', 'flex-direction: column'], 1,
      'align-self 可以为一个项目单独指定交叉轴对齐方式。',
    ),
    lesson(
      '自动换行与间距', 10,
      'flex-wrap 默认是 nowrap，宽度不足时项目会尝试收缩，或在无法收缩时溢出。改成 wrap 后，放不下的项目可以移到下一行。',
      '在横向多行布局中，gap 写两个值时先写行间距，再写列间距。它只在相邻项目或相邻行之间留空，容器边缘可以用 padding 留白。',
      '一行能放几项还取决于间距。三个 100px 宽的项目加两段 10px 间距，共需要 320px。',
      tiles,
      `.shelf {
  display: flex;
  width: 240px;
  flex-wrap: nowrap;
  gap: 0;
}

${tileStyle}
.shelf > div {
  box-sizing: border-box;
  flex: 0 0 100px;
}`,
      '开启自动换行，将行距设为 8px、列距设为 12px，让第三项移到下一行。',
      [`nowrap;
  gap: 0`, `wrap;
  gap: 8px 12px`],
      [['.shelf', 'flex-wrap', 'wrap'], ['.shelf', 'row-gap', '8px'], ['.shelf', 'column-gap', '12px']],
      '横向多行布局中，gap: 8px 12px 的第二个值是什么？',
      ['外边距', '行间距', '列间距'], 2,
      '两个值依次设置 row-gap 和 column-gap。',
    ),
    lesson(
      '弹性伸缩与搜索栏', 11,
      '搜索栏常见的需求是按钮保留自然宽度，输入框填满剩下的空间。flex 的三个值分别控制增长系数、收缩系数和分配空间前的基础尺寸。',
      'flex: 1 1 0 表示可以增长和收缩，从零基础尺寸开始分配空间。按钮用 flex: 0 0 auto 保留自身尺寸。切换窄屏观察两者如何配合。',
      '输入框有默认最小尺寸。允许它继续缩小时，可以显式设置 min-width: 0，避免把右侧按钮推走。',
      `<div class="search">
  <input aria-label="书名" placeholder="搜索书名">
  <button type="button">查找</button>
</div>`,
      `.search { display: flex; gap: 8px; }
input {
  flex: 0 1 100px;
  min-width: 0;
  padding: 8px;
  border: 1px solid #89a5e2;
  border-radius: 10px;
}
button {
  flex: 0 0 auto;
  border: 0;
  padding: 8px 18px;
  border-radius: 10px;
  background: #365bd8;
  color: white;
}`,
      '把输入框的 flex 改成 1 1 0，让它吃掉空余宽度，按钮不伸缩。',
      ['0 1 100px', '1 1 0'],
      [['input', 'flex-grow', '1'], ['input', 'flex-shrink', '1'], ['input', 'flex-basis', '0px'], ['button', 'flex-grow', '0'], ['button', 'flex-shrink', '0']],
      '两个项目增长系数分别是 1 和 2，没有尺寸限制时如何分配 90px 剩余空间？',
      ['30px 和 60px', '45px 和 45px', '60px 和 30px'], 0,
      '增长系数用来按比例分配剩余空间，最终宽度还与每个项目的基础尺寸有关。',
    ),
  ]),
  chapter(5, 'Grid 与响应式布局', '让同一页面适应不同宽度', [
    lesson(
      '用 fr 平分网格', 9,
      'Grid 可以同时规划行和列。把 display 设为 grid 后，用 grid-template-columns 描述每一列的宽度，浏览器会依次放入子元素。',
      'fr 表示可分配空间的一份。1fr 1fr 会平分剩余空间，也能写成 repeat(2, 1fr)。这里容器宽 248px，扣除 8px 间隙，刚好每列 120px。',
      '项目自身的最小内容宽度可能阻碍等分。遇到很长的连续文本，可以同时考虑 minmax(0, 1fr) 和断行规则。',
      schedule,
      `.program {
  display: grid;
  width: 248px;
  grid-template-columns: 1fr;
  gap: 8px;
}

${programStyle}`,
      '把四块日程排成等宽两列，用 repeat() 让每列占一份。',
      ['columns: 1fr', 'columns: repeat(2, 1fr)'],
      [['.program', 'display', 'grid'], ['.program', 'grid-template-columns', '120px 120px']],
      '可分配空间为 300px，1fr 2fr 会怎样划分？',
      ['100px 和 200px', '150px 和 150px', '200px 和 100px'], 0,
      '两列合计三份，第一列取一份，第二列取两份。',
    ),
    lesson(
      '行轨道与间距', 9,
      '显式写出的行称为显式轨道。内容比规划的行更多时，浏览器会继续生成隐式行。可以用 grid-auto-rows 管理这些新增行的高度。',
      '这里没有写 grid-template-rows，因此两行都使用自动行规则。gap 可以用两个值分别控制上下行、左右列之间的空间。',
      '固定行高适合内容长度确定的格子。真实页面有长文字时，可用 minmax(48px, auto) 让行高随内容增加。',
      schedule,
      `.program {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-auto-rows: 40px;
  gap: 2px;
}

${programStyle}`,
      '把自动生成的行高改成 48px，行距调到 12px，列距调到 8px。',
      [`40px;
  gap: 2px`, `48px;
  gap: 12px 8px`],
      [['.program', 'grid-auto-rows', '48px'], ['.program', 'row-gap', '12px'], ['.program', 'column-gap', '8px']],
      '哪个属性控制自动生成的行轨道大小？',
      ['grid-template-columns', 'row-gap', 'grid-auto-rows'], 2,
      'grid-auto-rows 管理隐式行，row-gap 只控制行与行之间的距离。',
    ),
    lesson(
      '让标题跨越多列', 9,
      '三列网格有四条纵向网格线。grid-column 可以用起点和终点指定一个项目占据的范围，例如 1 / 3 会覆盖前两列。',
      '负数可以从显式网格末尾倒着数。-1 代表最后一条线，因此 1 / -1 能让标题横跨整个显式网格。也可用 span 2 表示跨两列。',
      'grid-column 写在要跨列的子项上。写在外层容器上，无法决定其中某个标题的跨度。',
      schedule,
      `.program {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

${programStyle}
.program h2 {
  grid-column: 1 / 2;
}`,
      '把标题的终点改为最后一条网格线 -1，让三个时间段并排放在下一行。',
      ['1 / 2', '1 / -1'],
      [['h2', 'grid-column-start', '1'], ['h2', 'grid-column-end', '-1']],
      '从第 1 条线排到第 4 条线，占几列？',
      ['4 列', '3 列', '1 列'], 1,
      '列是两条相邻网格线之间的空间，四条线之间共有三列。',
    ),
    lesson(
      '自动适配列数', 11,
      'repeat() 里的列数可以交给浏览器计算。auto-fit 会尽量放入可容纳的列，折叠没有项目使用的空列。minmax() 则给每列规定最小和最大尺寸。',
      '这里每列至少 160px，列间隔 8px。300px 的预览扣除页边后只够一列，600px 则能排下三列。各列用 1fr 分享余下宽度。',
      '如果可用区域比最小列宽还窄，网格仍可能溢出。可进一步尝试 minmax(min(100%, 160px), 1fr)。',
      schedule,
      `.program {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(2, 1fr);
}

${programStyle}`,
      '把固定两列改为 repeat(auto-fit, minmax(160px, 1fr))，切换窄屏查看单列效果。',
      ['repeat(2, 1fr)', 'repeat(auto-fit, minmax(160px, 1fr))'],
      [['.program', 'grid-template-columns', '268px', 300], ['.program', 'grid-template-columns', '184px 184px 184px', 600]],
      'auto-fit 中的 minmax(160px, 1fr) 表达什么？',
      ['每列固定 160px', '每列至多 160px', '每列至少 160px，再分配剩余空间'], 2,
      '第一个参数是最小轨道尺寸，第二个参数允许列宽随剩余空间增长。',
    ),
    lesson(
      '媒体查询与断点', 11,
      '@media 根据预览窗口的条件启用一组规则。max-width: 360px 表示视口宽度小于或等于 360px，本课可以点「窄屏」模拟 300px 的视口。',
      '先写通用样式，再在媒体查询里只修改需要改变的属性。这里沿用原来的网格和间距，把两列改成单列。练习会同时检查两种尺寸。',
      '查询的是预览视口宽度，和单张卡片的宽度是两回事。规则生效后仍要遵守优先级与书写顺序。',
      schedule,
      `.program {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

${programStyle}
@media (max-width: 360px) {
  .program {
    /* 窄屏规则 */
  }
}`,
      '在媒体查询里写一列 1fr，保持宽屏两列。切换窄屏观察时间段排列。',
      ['/* 窄屏规则 */', 'grid-template-columns: 1fr;'],
      [['.program', 'grid-template-columns', '268px', 300], ['.program', 'grid-template-columns', '280px 280px', 600]],
      '窗口宽度正好为 360px 时，max-width: 360px 生效吗？',
      ['生效', '不生效', '取决于屏幕像素密度'], 0,
      'max-width 的范围包含边界值。匹配后，规则参与正常层叠。',
    ),
    lesson(
      '用 clamp 限制流式字号', 10,
      '1vw 是视口宽度的百分之一。让标题字号跟随视口宽度可以节省空间，但只用 vw 可能让小窗口中的字过小，或在大屏幕上过大。',
      'clamp() 接受下限、理想值和上限。预览宽 300px 时 5vw 是 15px，宽 600px 时是 30px。加上上下限后，字号会被控制在合适范围内。',
      '字号应当照顾用户的文字偏好。上下限使用 rem，并在实际页面中测试浏览器缩放后的可读性。',
      invitation,
      `.card {
  padding: 14px;
  border-radius: 14px;
  color: #224083;
  background: #e5edff;
}
h1 { font-size: 5vw; }`,
      '把标题字号改成 clamp(1.25rem, 5vw, 1.75rem)。窄屏至少 20px，宽屏至多 28px。',
      ['5vw', 'clamp(1.25rem, 5vw, 1.75rem)'],
      [['h1', 'font-size', '20px', 300], ['h1', 'font-size', '28px', 600]],
      'clamp(20px, 5vw, 28px) 在 480px 宽的视口下取多少？',
      ['20px', '24px', '28px'], 1,
      '480px 的 5% 是 24px，在上下限之间，所以直接采用理想值。',
    ),
  ]),
  chapter(6, '动效与读书会实战', '从交互细节到完整活动卡片', [
    lesson(
      '变换与旋转中心', 9,
      'transform 可以平移、旋转或缩放已经排好位置的元素。rotate() 使用角度单位 deg。这里是从左向右的排版，正角度顺时针转，负角度反方向转。',
      'transform-origin 决定变换围绕哪个点进行。试试 center 和 left top，观察同样的旋转角度如何改变书签的位置。',
      '变换只改变绘制位置，周围元素仍按原来的空间排版。旋转时留出余量，避免遮挡附近的内容。',
      `<div class="tag">本周推荐</div>
<p>海边的故事，从这里开始。</p>`,
      `.tag {
  box-sizing: border-box;
  width: 120px;
  height: 40px;
  margin: 12px 0 18px;
  padding: 6px 18px;
  border-radius: 8px;
  color: white;
  background: #4265df;
  transform-origin: left top;
  transform: none;
}`,
      '把变换中心改到书签正中，用 rotate(-6deg) 向左轻轻倾斜。',
      [`left top;
  transform: none`, `center;
  transform: rotate(-6deg)`],
      [['.tag', 'transform-origin', '60px 20px'], ['.tag', 'transform', 'matrix(0.994522, -0.104528, 0.104528, 0.994522, 0, 0)']],
      '改变旋转中心应该调整什么？',
      ['transform-origin', 'transform-style', 'text-align'], 0,
      'transform-origin 控制变换基点，元素的原始排版位置仍然保留。',
    ),
    lesson(
      '悬停与平滑过渡', 10,
      ':hover 匹配被指针悬停的元素，:focus-visible 能为键盘操作提供可见反馈。按钮在这两种状态下向上移动少许，提示它可以互动。',
      'transition 依次声明要过渡的属性、时长和速度曲线。写在默认状态上，指针进入和离开时都会平滑过渡。修改后在按钮上来回移动指针试试。',
      '键盘用户也需要看到焦点。不要为了外观直接移除焦点轮廓，保留默认轮廓或设计清晰的替代样式。',
      '<button type="button">预约座位</button>',
      `button {
  margin: 14px 6px;
  padding: 10px 20px;
  background: #365bd8;
  border: 0;
  color: white;
  border-radius: 12px;
  transition: transform 0s ease;
}
button:hover,
button:focus-visible {
  transform: translateY(-6px);
}`,
      '把 transform 的过渡时间改为 300ms，再悬停和移开鼠标观察变化。',
      ['0s ease', '300ms ease'],
      [['button', 'transition-property', 'transform'], ['button', 'transition-duration', '0.3s']],
      '过渡要在进入和离开时都生效，通常把 transition 写在哪里？',
      ['只写在 :hover', '按钮的默认规则中', '只写在 :focus-visible'], 1,
      '默认规则在两种状态下都生效，移开指针后仍然保留过渡设置。',
    ),
    lesson(
      '关键帧与减少动态效果', 11,
      '@keyframes 给动画命名，from 和 to 对应开始与结束，中间还可以用百分比设置关键帧。animation 决定元素播放哪组关键帧、持续多久、播放几次。',
      '这个提示在每次运行时轻轻进入一次。系统开启减少动态效果后，媒体查询会让时长归零。按 Ctrl+Enter 可以从头查看。',
      '结束后元素会回到自身样式。让默认外观和最后一帧一致，可以避免动画结束时突然跳动。',
      '<p class="notice">✓ 已加入海风读书会</p>',
      `@keyframes arrive {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.notice {
  padding: 14px;
  border-radius: 12px;
  color: #065f46;
  background: #d1fae5;
  animation: none 600ms ease-out 1;
}
@media (prefers-reduced-motion: reduce) {
  .notice { animation-duration: 0s; }
}`,
      '让提示使用上面的 arrive 关键帧，只播放一次，保留减少动态效果的处理。',
      ['none 600ms', 'arrive 600ms'],
      [['.notice', 'animation-name', 'arrive'], ['.notice', 'animation-iteration-count', '1']],
      '怎样响应用户希望减少动态效果的系统偏好？',
      ['加快所有循环动画', '让所有元素透明', '使用 prefers-reduced-motion 查询'], 2,
      '这个媒体特性允许页面减少非必要动画，同时保留提示本身。',
    ),
    lesson(
      '实战一 · 设计活动卡片', 12,
      '接着 HTML 课程里的海风读书会，先给活动信息设计一个容器。地点时间、活动名、说明和预约按钮已经排好阅读顺序。打开「查看 HTML」确认各自的标签。',
      '浅色渐变把内容归成一组，深色文字保证容易阅读。时间和按钮引用同一个 --accent。接下来给边缘留出空间，避免文字直接贴在渐变边界上。',
      '如果把颜色变量写在 button 内，和按钮并列的内容就无法继承它。把共用主题色放到 .event 上。',
      signup,
      `.event {
  --accent: #365bd8;
  padding: 0;
  border-radius: 0;
  color: #1c315e;
  background: linear-gradient(110deg, #e0f3ff, #eeeaff);
}
.event small { color: var(--accent); }
.event p { font-size: 14px; }
.event button {
  background: var(--accent);
  color: white;
  font-weight: 600;
  border: 0;
  border-radius: 12px;
  padding: 10px 16px;
}`,
      '把活动卡片四周的内边距和四个圆角都设为 18px，保留按钮自己的圆角。',
      [`padding: 0;
  border-radius: 0`, `padding: 18px;
  border-radius: 18px`],
      [['.event', 'padding', '18px'], ['.event', 'border-radius', '18px'], ['button', 'border-radius', '12px']],
      '卡片背景不变，怎样让时间和按钮一起换色？',
      ['修改 .event 上的 --accent', '修改 button 的 border', '修改 p 的 font-size'], 0,
      '时间的文字和按钮的背景都从同一个自定义属性取色。',
    ),
    lesson(
      '实战二 · 对齐预约入口', 12,
      '把活动信息看作一个整体，把预约按钮看作另一个整体。两者是 .event 的直接子元素，正适合使用 Flexbox。标题和说明还可以在各自的小组里自然排列。',
      '让按钮保留本身宽度，文字块在需要时换行。gap 保证两者之间有最小间隙，space-between 再把多出的空间放到中间。',
      '若给内部的文字组开启 flex，标题、时间和说明反而会被排到一行。检查容器是否同时包含文字组和按钮。',
      signup,
      `.event {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 12px;
}
.event button { flex: none; }
${eventStyle}`,
      '让文字和预约按钮在主轴上分居两端，在交叉轴上居中。保留 12px 间距。',
      [`align-items: flex-start;
  justify-content: flex-start`, `align-items: center;
  justify-content: space-between`],
      [['.event', 'display', 'flex'], ['.event', 'justify-content', 'space-between'], ['.event', 'align-items', 'center'], ['.event', 'column-gap', '12px']],
      '按钮的 flex: none 在这里有什么作用？',
      ['隐藏按钮', '让按钮占满余下空间', '让按钮不参与弹性增长和收缩'], 2,
      'none 等价于 0 0 auto。按钮沿主轴保留自己的基础尺寸。',
    ),
    lesson(
      '实战三 · 完成响应式报名卡', 15,
      '最后把桌面版变成适合小屏的报名卡。宽屏读者从左侧读到右侧的预约入口。窄屏下，改为先读活动信息、再点下方的全宽按钮。',
      '在宽度不超过 360px 时把主轴改成 column。此时交叉轴变为水平方向，align-items: stretch 会让自动宽度的子项横向伸展。试着切换窄屏，检查文字和按钮是否对齐。',
      '如果按钮被写死了宽度，stretch 无法按预期撑满它。检查按钮的宽度设置，并保留宽屏下原有的排列方式。',
      signup,
      `@media (max-width: 360px) {
  article.event {
    /* 在这里完成窄屏布局 */
  }
}

.event {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.event button { flex: none; }
${eventStyle}`,
      '在媒体查询里改成纵向排列并横向拉伸。窄屏按钮铺满，宽屏保持横向居中对齐。',
      ['/* 在这里完成窄屏布局 */', `flex-direction: column;
    align-items: stretch;`],
      [['.event', 'display', 'flex'], ['.event', 'flex-direction', 'column', 300], ['.event', 'align-items', 'stretch', 300], ['button', 'width', '232px', 300], ['.event', 'flex-direction', 'row', 600], ['.event', 'align-items', 'center', 600]],
      '为什么切到 column 后，stretch 能把按钮横向拉宽？',
      ['主轴仍然是水平的', '此时交叉轴是水平的', '媒体查询会自动增加按钮宽度'], 1,
      'align-items 管理交叉轴。主轴竖直时，自动宽度的按钮可以沿水平的交叉轴伸展。',
    ),
  ]),
]

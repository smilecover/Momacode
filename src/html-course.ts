import { chapter, type Lesson } from './course'

function lesson(
  title: string, minutes: number, explanation: string, detail: string, pitfall: string,
  code: string, task: string, replace: [string, string], check: [string, string?],
  question: string, options: [string, string, string], answer: number, reason: string,
): Omit<Lesson, 'id' | 'chapter' | 'number'> {
  const [selector, text] = check
  const solution = code.replace(replace[0], () => replace[1])
  return { title, minutes, explanation, task, code, question, options, answer, reason,
    html: { detail, pitfall, selector, text, solution } }
}

const firstPage = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>小墨的主页</title>
</head>
<body>
  <h1>你好，HTML！</h1>
  <p>这是我的第一个网页。</p>
</body>
</html>`

const eventHeader = `<header>
  <h1>海风读书会</h1>
  <nav aria-label="活动导航">
    <a href="#about">介绍</a>
    <a href="#schedule">日程</a>
    <a href="#signup">报名</a>
  </nav>
</header>`
const about = `<section id="about">
  <h2>活动介绍</h2>
  <p>共读一本关于海洋的书。</p>
  <time datetime="2027-05-16">5 月 16 日</time>
</section>`
const schedule = `<section id="schedule">
  <h2>日程</h2>
  <table>
    <caption>上午场安排</caption>
    <thead>
      <tr><th scope="col">时间</th><th scope="col">主题</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">09:00</th><td>签到</td></tr>
    </tbody>
  </table>
</section>`
const signup = `<section id="signup">
  <h2>报名</h2>
  <form method="post" action="/join">
    <label for="nick">昵称</label>
    <input id="nick" name="nickname" required>
    <button type="submit">提交报名</button>
  </form>
</section>`
const faq = `<section id="faq">
  <h2>常见问题</h2>
  <details>
    <summary>需要带什么？</summary>
    <p>自带一本喜欢的书。</p>
  </details>
</section>`
const photo = '<img src="sun.svg" alt="海上日出" width="210" height="105">'
const talk = '<tr><th scope="row">09:30</th><td>共读</td></tr>'
const email = '<label for="mail">邮箱</label>\n    <input id="mail" type="email" name="email" required>'
const aboutWithPhoto = about.replace('  <p>', '  ' + photo + '\n  <p>')
const fullSchedule = schedule.replace('    </tbody>', '      ' + talk + '\n    </tbody>')
const fullSignup = signup.replace('    <button', '    ' + email + '\n    <button')
const footer = '<footer><a href="#top">回到顶部</a></footer>'

function eventPage(...sections: string[]) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>海风读书会 · 活动报名</title>
</head>
<body id="top">
${eventHeader}
<main>
${sections.join('\n')}
</main>
${footer}
</body>
</html>`
}

export const htmlChapters = [
  chapter(1, '写出第一张网页', '理解文档、标签、属性和层级', [
    lesson('认识 HTML 文档骨架', 8,
      'HTML 用标签描述内容的结构。把右侧代码保存为 index.html，就可以用浏览器打开。第一行 <!doctype html> 让浏览器按标准模式解析文档。',
      '<html> 是根元素。<head> 提供网页标题、字符编码等信息，<body> 放读者能看到的内容。先对照 <h1> 和 <p> 看预览，改一个字观察变化。后面的短示例可以直接放进 body。',
      '<title> 显示在浏览器标签页里。想改正文的大标题，要编辑 <h1>。',
      firstPage, '保留网页标题，把正文里的一级标题改成「我的学习日记」。',
      ['你好，HTML！', '我的学习日记'], ['body h1', '我的学习日记'],
      '哪一部分放网页中可见的段落？', ['<head>', '<body>', '<title>'], 1,
      '段落属于页面正文，放在 body 里。head 负责提供文档信息。'),
    lesson('标签、属性与嵌套', 7,
      '在 <p lang="en">Hello</p> 中，p 是标签名，lang 是属性名，en 是属性值。开始标签、内容和结束标签合在一起构成一个段落元素。',
      '浏览器把嵌套结构读成一棵树。示例里 strong 是 p 的子元素。先关闭里面的标签，再关闭外层。br、img、input 属于空元素，不能包裹内容，也没有结束标签。',
      '属性写在开始标签内。使用英文引号包住属性值，中文弯引号会变成值的一部分。',
      `<p>今天学习 <strong>HTML</strong>。</p>
<p>Hello, world!</p>`, '给第二段加上 lang="en"，让读屏软件知道要切换语言。',
      ['<p>Hello', '<p lang="en">Hello'], ['p[lang="en"]', 'Hello, world!'],
      '哪种写法正确表达段落中的重点？', ['<p><strong>重点</strong></p>', '<p><strong>重点</p></strong>', '<p strong>重点</p>'], 0,
      'strong 位于 p 内部，应先闭合 strong。缩进可以帮助检查配对关系。'),
    lesson('字符编码与移动端视口', 7,
      '用 <meta charset="utf-8"> 告诉浏览器如何把字节读成文字，并将文件实际保存为 UTF-8。把字符集声明放在 head 的最前面，能尽早确定解码方式。',
      '移动浏览器可能默认采用较宽的布局视口。用 name="viewport" 配合 content="width=device-width, initial-scale=1"，让初始宽度跟随设备。标题应简洁描述当前页面，方便从多个标签页中找回。',
      '不要用 user-scalable=no 限制缩放。添加视口声明后仍要检查图片和表格有没有超出小屏幕。',
      firstPage, '在 head 中加入视口声明，同时指定设备宽度和初始缩放比例 1。',
      ['  <title>', '  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>'],
      ['head meta[name="viewport"][content*="width=device-width"][content*="initial-scale=1"]'],
      '文档中哪项声明字符编码？', ['lang', 'viewport', 'charset'], 2,
      'charset 决定如何解码文本，lang 描述语言，viewport 控制布局视口。'),
    lesson('标题大纲与段落', 6,
      '把网页想成一本书。h1 表达整页主题，h2 划分主要章节，h3 细分当前章节。HTML 提供 h1 到 h6 六级标题，读屏用户可以按标题浏览页面。',
      '每个独立段落使用 p。如果一段内容内确实需要换行，例如地址或诗句，使用 br。主题发生转折时可以用 hr。标题和段落之间的距离交给 CSS。',
      '不要因为想让字小一点就从 h1 跳到 h4。p 里也不能放另一个段落或标题。',
      `<h1>旅行笔记</h1>
<h2>第一天</h2>
<p>沿着海岸散步。</p>
<p>在灯塔看日出。</p>`, '在最后一个段落前加入三级标题「清晨」，表示它属于第一天。',
      ['<p>在灯塔', '<h3>清晨</h3>\n<p>在灯塔'], ['h2 ~ h3:has(+ p)', '清晨'],
      '同一篇文章的两个平级章节应怎样标记？', ['分别使用 h2 和 h3', '都使用 h2', '都使用 br'], 1,
      '相同级别的标题表示并列关系。h3 通常属于前面一个 h2 的下级。'),
    lesson('空白、注释与字符引用', 7,
      '普通 HTML 文本中，连续空格和换行通常会折叠成一个空格。要原样显示标签示例，可以用 &lt; 写小于号，&gt; 写大于号，&amp; 写与号。',
      '浏览器会把字符引用转换为对应字符，再把它作为文字显示。<!-- 和 --> 之间是注释，可以记录编辑说明。试着在文字旁添加一条注释，观察预览。',
      '注释仍然出现在源文件里，不能拿来存放密码。想保留换行和缩进时可以使用 pre。',
      `<!-- 标签小抄 -->
<p>段落标签是 &lt;p&gt;</p>
<p>链接标签是 ...</p>`, '替换省略号，让第二段原样显示文字「链接标签是 <a>」。',
      ['...', '&lt;a&gt;'], ['p:nth-of-type(2):not(:has(a))', '链接标签是 <a>'],
      '如何在页面中显示字面量 < 而不开始一个标签？', ['&lt;', '&gt;', '&amp;'], 0,
      '&lt; 会被解析为小于号。用转义后的文字就能讲解 HTML 标签本身。'),
    lesson('id、class 与自定义数据', 8,
      'id 为某个元素提供文档内唯一的名字，可供页内链接和表单标签引用。class 可以把多个元素归为一类，一个元素也能拥有多个以空格分隔的类名。',
      '示例中 .note 选中所有笔记，.important 只给重点笔记添加边框。data-level 存放应用自己的数据，可以用元素的 dataset.level 读取。把具体数据放在属性里，页面显示的说明仍需写在正文中。',
      '不要通过复制代码制造相同的 id。data-* 不会自动改变元素的显示效果。',
      `<style>
  .note { padding: 8px; }
  .important { border-left: 4px solid coral; }
</style>
<p class="note" id="first">复习标题</p>
<p class="note" data-level="2">复习属性</p>`, '保留原来的类名，给第二条笔记再加一个 important 类，观察左边框。',
      ['class="note" data', 'class="note important" data'], ['p.note.important[data-level="2"]'],
      '如何让两个段落共用同一组样式？', ['设置相同 id', '设置同一个 class', '都写上 title'], 1,
      '同一个类名可以用于多个元素，一个元素也可以同时属于多个类。'),
  ]),
  chapter(2, '文本与语义结构', '组织文章、列表、导航和分区', [
    lesson('重要性、重音与标记', 6,
      'strong 表示重要或紧急的内容，em 表示朗读时需要加重语气的词，mark 用来突出与当前上下文有关的内容，例如搜索命中的字词。',
      '读一遍“是我选的书”，分别给“我”和“书”加 em，句子的重点会随之变化。只想调整颜色或粗细时，用 span 配合 CSS 即可。',
      '不要用一个加粗的段落冒充章节标题。标题层级能帮读者和辅助技术浏览全文。',
      `<p><strong>提醒：</strong>周六还书。</p>
<p>是<em>我</em>选的书。</p>
<p>搜索结果：海边的书店</p>`, '用 mark 包住搜索结果中的「书店」，保留前面的文字。',
      ['海边的书店', '海边的<mark>书店</mark>'], ['p mark', '书店'],
      '哪一个元素最适合强调紧急提醒？', ['span', 'mark', 'strong'], 2,
      'strong 传达重要性。mark 主要突出与当前阅读目的相关的片段。'),
    lesson('无序、有序与描述列表', 8,
      '物品清单用 ul，操作步骤用 ol。两者都用 li 包住每一项。顺序很重要时，用有序列表可以在插入新步骤后自动调整编号。',
      'ol 的 start 可以让编号从指定整数开始。需要子列表时，把它放进所属的 li。术语表改用 dl，其中 dt 是术语，dd 是说明，一个术语可以有多条说明。',
      '不要在两个并列的 li 之间直接放子列表，子列表应有明确的所属项。',
      `<ul>
  <li>笔记本</li>
  <li>铅笔</li>
</ul>
<ol>
  <li>打开书</li>
  <li>阅读目录</li>
</ol>
<dl>
  <dt>目录</dt><dd>章节名称清单</dd>
</dl>`, '把有序列表变成接续上文的步骤，让编号从 3 开始。',
      ['<ol>', '<ol start="3">'], ['ol[start="3"]:has(> li + li)'],
      '一组术语与定义应该使用哪组元素？', ['dl、dt、dd', 'ol、li', 'ul、li'], 0,
      'dl 把术语与对应说明关联起来，读者可以直接看出哪一段解释哪个概念。'),
    lesson('引用、代码和预格式文本', 8,
      '短引用可以写在 q 中，独立成段的引文使用 blockquote。引用作品的标题可使用 cite，来源链接需要另外提供给读者。',
      '行内代码使用 code，保留多行缩进时组合 pre 和 code。pre 会保留空格和换行，但其中的 HTML 标记仍会被解析，所以代码里的尖括号仍需转义。',
      'blockquote 的 cite 属性用于提供来源地址，浏览器不会自动把它显示为可点击的链接。',
      `<blockquote>
  <p>风把书翻到了下一页。</p>
</blockquote>
<p>摘自《海风日记》</p>
<pre><code>&lt;p&gt;
  海边
&lt;/p&gt;</code></pre>`, '用 cite 标记作品名「海风日记」，把书名号留在标签外面。',
      ['海风日记', '<cite>海风日记</cite>'], ['p cite', '海风日记'],
      '为什么要在多行代码外面加 pre？', ['执行代码', '保留缩进和换行', '下载源文件'], 1,
      'pre 保留排版用的空白字符，code 说明这段内容是计算机代码。'),
    lesson('页眉、导航、主体和页脚', 8,
      'header 放介绍性内容，nav 放主要导航，main 包含页面的核心内容，footer 放版权、联系等补充信息。读屏用户可以在这些区域之间跳转。',
      '一个页面通常只有一个可见的 main。页面可以有多个 nav，例如站点导航和文章目录。分别添加名称能帮助读者区分它们。',
      '不必给每一组链接都套 nav。文章里的普通参考链接不一定构成主要导航。',
      `<header>
  <h1>小墨书架</h1>
  <div><a href="#news">新书</a></div>
</header>
<main id="news"><h2>新书推荐</h2></main>
<footer>每周六更新</footer>`, '把页眉中包住链接的 div 改成 nav，添加 aria-label="主导航"。',
      ['<div><a href="#news">新书</a></div>', '<nav aria-label="主导航"><a href="#news">新书</a></nav>'],
      ['header nav[aria-label="主导航"] > a[href="#news"]'],
      '哪一部分最适合放本页独有的文章内容？', ['nav', 'footer', 'main'], 2,
      'main 标出页面的主要内容，让读者能跳过站点中反复出现的导航和页眉。'),
    lesson('文章、主题分区与旁注', 7,
      '一篇文章或一条能独立转载的评论适合用 article。section 表示有共同主题的一段内容，通常有自己的标题。aside 用来提供相关但可以单独阅读的补充信息。',
      '先问这块内容离开页面是否仍有独立意义。独立书评可用 article，书评里的剧情与人物分析可各用一个 section。只为排版而分组时用 div。',
      'aside 描述的是内容关系，即使旁注显示在正文正下方，也可以使用它。',
      `<article>
  <h1>海边书店短评</h1>
  <section><h2>人物</h2><p>主角是一位店员。</p></section>
</article>
<div>相关阅读：灯塔日记</div>`, '将末尾的相关阅读改为文章之外的 aside。',
      ['<div>相关阅读：灯塔日记</div>', '<aside>相关阅读：灯塔日记</aside>'], ['article + aside', '相关阅读：灯塔日记'],
      '只为了加一层布局容器，应该优先使用什么？', ['div', 'article', 'section'], 0,
      'div 不会声明额外的内容语义，适合纯粹的布局分组。'),
    lesson('原生折叠面板', 6,
      'details 自带展开和收起行为，summary 提供可点击的摘要。把摘要作为第一个子元素，正文紧随其后。用 Tab 聚焦摘要，再按回车试试。',
      'open 是布尔属性。元素上有这个属性就会初始展开，删除它才会初始收起。可以把多个问答各自放入一个 details。',
      'open="false" 依然包含 open 属性，所以页面初次显示时仍会展开。',
      `<details>
  <summary>需要报名吗？</summary>
  <p>可以在活动当天现场报名。</p>
</details>`, '让这条问答在重新运行时默认展开，然后点击摘要收起。',
      ['<details>', '<details open>'], ['details[open]:has(> summary:first-child)'],
      '怎样让面板初始收起？', ['open="0"', '去掉 open', 'open="false"'], 1,
      '布尔属性看是否存在，不能用 false 字符串表示关闭。'),
  ]),
  chapter(3, '链接、图像与媒体', '处理路径、图片、音视频和 SVG', [
    lesson('相对路径与页内锚点', 8,
      'a 的 href 指定目标。notes.html 指向同目录的文件，../index.html 先回到上一级，/help 从站点根目录开始，完整网址则包含协议和主机名。',
      '页内跳转时，给目标设置唯一 id，在链接里写 # 加上这个名字。试着把开头和结尾双向连接。练习区只处理页内跳转，外部地址不会打开。',
      '链接文字应说明目的地，例如“查看日程”。只写“这里”，离开上下文就很难理解。',
      `<h1 id="top">海边路线</h1>
<a href="#pier">前往码头</a>
<p style="margin-top: 18rem" id="pier">抵达码头</p>
<a>回到顶部</a>`, '给最后一个链接添加目标，让它跳回页面开头的标题。',
      ['<a>回到顶部', '<a href="#top">回到顶部'], ['a[href="#top"]', '回到顶部'],
      '同一页内有 id="pier" 的元素，目标地址应该写什么？', ['pier.html', '/pier', '#pier'], 2,
      '片段标识符以 # 开头，后面的字符串与目标 id 匹配。'),
    lesson('图片路径与替代文本', 8,
      'img 的 src 指向图片，alt 为无法看到图片的读者传递它在这里表达的信息。练习区内置 moma.png、sun.svg 和 moon.svg，可以直接修改文件名实验。',
      '如果头像旁已有同样的姓名，装饰性图片可以使用 alt=""。图片是链接中唯一的内容时，替代文本要说明链接用途。写出合适的 width 和 height 可以让浏览器提前分配空间。',
      '缺少 alt 和提供空 alt 的含义不同。不要把文件名当成有意义的图片说明。',
      `<p>今天的讲师</p>
<img src="moma.png" width="80" height="80" alt="头像">`, '把头像的替代文本改为「讲师小墨」。也可以临时改错文件名，观察加载失败的效果。',
      ['alt="头像"', 'alt="讲师小墨"'], ['img[src="moma.png"][alt="讲师小墨"]'],
      '一张纯装饰图片应该怎样处理替代文本？', ['写 alt=""', '删除 alt', '使用图片路径'], 0,
      '空替代文本表示图片不增加正文信息，辅助技术通常会跳过它。'),
    lesson('组合插图和图注', 7,
      'figure 可以把插图、代码示例或图表与说明组织成独立整体。figcaption 是读者可见的说明，可以记录日期、来源或背景。',
      '把 figcaption 放在 figure 的第一个或最后一个子元素位置。示例中的 alt 描述画面，图注补充拍摄时间。两者可以各自提供不同信息。',
      '避免把同一句长说明同时写进 alt 和 figcaption，让读屏用户重复听两遍。',
      `<figure>
  ${photo}
  <p>清晨六点的海湾</p>
</figure>`, '把图下的普通段落改成 figcaption，保留图注文字。',
      ['<p>清晨六点的海湾</p>', '<figcaption>清晨六点的海湾</figcaption>'],
      ['figure > figcaption:last-child', '清晨六点的海湾'],
      '哪个标签能提供可见的图注？', ['alt', 'figcaption', 'title'], 1,
      'figcaption 把说明与 figure 中的内容关联起来，并且在页面上可见。'),
    lesson('用 picture 适配不同宽度', 9,
      'picture 让浏览器按顺序检查 source 的 media 条件和资源类型。找不到可用候选时使用末尾 img 的 src。这里用日景与夜景的差异展示浏览器选择了哪一个资源。',
      'source 的候选资源写在 srcset。仅需适应像素密度时，也可直接给 img 写 srcset="small.png 1x, large.png 2x"。对于宽度描述符，如 480w，sizes 用来说明图片预计占用的布局宽度。',
      'picture 内仍然需要 img，用它提供回退资源、尺寸和替代文字。这里的 media 判断的是预览窗口的宽度。',
      `<picture>
  <source media="(min-width: 1200px)" srcset="moon.svg">
  <img src="sun.svg" alt="海湾风景" width="220">
</picture>`, '把夜景的最小宽度调为 300px。切换专注练习，观察不同预览宽度下的结果。',
      ['1200px', '300px'], ['picture > source[media="(min-width: 300px)"][srcset="moon.svg"]'],
      '当所有 source 的条件都不满足时，使用什么？', ['第一个 source', '最后一个 source', 'img 的回退图片'], 2,
      '按条件选择 source 后仍需要 img 作为渲染元素和回退来源。'),
    lesson('音频、视频与播放控件', 9,
      'audio 和 video 可以用 controls 启用浏览器自带的播放控件。示例里的 tone.wav 是本地短提示音，手动点击播放。video 还可以设置 poster，让视频开始前显示封面。',
      '需要多种格式时，在元素里按优先顺序放多个 source，用 src 和 type 标注资源。视频字幕可以用 track 的 kind="captions"、srclang 和 src 指向 WebVTT 文件。下面的视频仅演示封面，没有视频文件。',
      '不要假设自动播放一定成功。为语音准备文字稿，为包含声音信息的视频提供字幕。',
      `<p>提示音示例</p>
<audio src="tone.wav" preload="none"></audio>
<p>视频封面示例</p>
<video poster="moon.svg" width="180"></video>`, '给 audio 加上 controls，运行后点播放，听一声短提示音。',
      ['<audio ', '<audio controls '], ['audio[controls][src="tone.wav"]'],
      '哪个属性用来设置视频开始前的封面？', ['poster', 'preload', 'controls'], 0,
      'poster 指定封面资源，preload 表示预加载提示，controls 提供播放控件。'),
    lesson('在 HTML 中绘制 SVG', 8,
      'SVG 使用矢量图形描述画面。viewBox="0 0 200 100" 定义从原点开始、宽 200 高 100 的坐标区域，实际显示尺寸可以通过 width 调节。',
      'rect 表示矩形，circle 使用 cx、cy 定位圆心，r 表示半径。后写的图形覆盖先写的图形。给有信息意义的图加上 title 和可访问名称。',
      'SVG 的 viewBox 区分大小写。圆心离边缘太近时，超出画布的部分可能被裁掉。',
      `<svg viewBox="0 0 200 100" width="230" role="img" aria-labelledby="sun">
  <title id="sun">蓝天和太阳</title>
  <rect width="200" height="100" fill="skyblue" />
  <circle cx="100" cy="50" r="15" fill="gold" />
</svg>`, '把太阳半径变成 30，观察直径怎样变化。',
      ['r="15"', 'r="30"'], ['svg circle[r="30"]'],
      '哪一组属性决定圆心位置？', ['width 和 height', 'cx 和 cy', 'fill 和 r'], 1,
      'cx 控制圆心水平位置，cy 控制垂直位置，r 决定半径。'),
  ]),
  chapter(4, '表格与无障碍', '组织数据，改善键盘和读屏体验', [
    lesson('表格、行与单元格', 7,
      '表格适合表达横向与纵向有对应关系的数据。table 包住整张表，tr 表示一行，th 表示表头单元格，td 表示普通数据单元格。',
      '先画出行列，再逐行编写。caption 紧跟在 table 的开始标签后，说明表格主题。示例中每行有两格，第一列表示书名，第二列表示页数。',
      '不要使用表格给普通网页排版，读屏软件会按行列关系解释它。',
      `<table>
  <caption>本周书单</caption>
  <tr><th>书名</th><th>页数</th></tr>
  <tr><td>潮汐</td><td>98</td></tr>
</table>`, '在末尾增加一行，依次填入「灯塔」和「120」。',
      ['</table>', '  <tr><td>灯塔</td><td>120</td></tr>\n</table>'],
      ['table tr:nth-of-type(3):has(> td + td)', '灯塔120'],
      '哪一个标签标记表头单元格？', ['tr', 'td', 'th'], 2,
      'th 表示表头，td 放数据。两种单元格都应当位于 tr 内。'),
    lesson('为表头标明方向', 8,
      'thead、tbody 和 tfoot 分别组织表头行、正文行和汇总行。它们给每组行明确的结构，便于维护、打印和应用不同的样式。',
      '使用 th 的 scope 属性说明它关联哪些数据。scope="col" 表示列头，scope="row" 表示行头。读到“3”这个数字时，关联的表头能说明它是周一的阅读篇数。',
      '把第一列文本加粗不会让 td 自动获得表头的含义。要用 th 表达这种关系。',
      `<table>
  <caption>阅读记录</caption>
  <thead><tr>
    <th scope="col">日期</th><th scope="col">篇数</th>
  </tr></thead>
  <tbody><tr>
    <td>周一</td><td>3</td>
  </tr></tbody>
  <tfoot><tr><th scope="row">合计</th><td>3</td></tr></tfoot>
</table>`, '把“周一”改成作用于本行的表头。',
      ['<td>周一</td>', '<th scope="row">周一</th>'], ['tbody th[scope="row"]', '周一'],
      'scope="col" 表示哪个方向的表头？', ['列', '行', '全表标题'], 0,
      'col 表示列，row 表示行。表格整体标题用 caption。'),
    lesson('跨行和跨列', 8,
      'colspan 表示单元格覆盖的列数，rowspan 表示它覆盖的行数。示例有三列，“上午”占两行，第二行只要再写两个单元格。',
      '每写一行就数一遍逻辑列数，也要计入上方已经占用的格子。最后一行的提示文字代表整行，可以把三个格子合并成一个。',
      '跨列后不要再补空的 td，否则会多出新的列。合并关系很复杂时，优先考虑拆成几个小表。',
      `<table>
  <tr><th>时段</th><th>时间</th><th>项目</th></tr>
  <tr><th rowspan="2">上午</th><td>9 点</td><td>签到</td></tr>
  <tr><td>10 点</td><td>分享</td></tr>
  <tr><td>午休</td></tr>
</table>`, '让“午休”单元格横向覆盖全部三列。',
      ['<td>午休', '<td colspan="3">午休'], ['td[colspan="3"]', '午休'],
      '一个单元格需要纵向占用两行，应该怎么写？', ['colspan="2"', 'rowspan="2"', 'rows="2"'], 1,
      'rowspan 决定跨几行。这里上一行已经占用的列，下一行应跳过。'),
    lesson('键盘导航与跳过链接', 8,
      '按 Tab 会在可聚焦元素之间前进，按 Shift+Tab 可以返回。带 href 的链接与原生按钮默认可聚焦。先按读者使用页面的顺序编排 HTML。',
      '长导航前可以放“跳到正文”链接，目标 main 设置 id 和 tabindex="-1"。这样链接可以把焦点移到正文，正文容器本身不会多占一个常规 Tab 停靠点。',
      '正数 tabindex 会人为改变焦点顺序。不要为了美观删掉键盘焦点提示。',
      `<a href="#content">跳到正文</a>
<nav><a href="#more">更多</a></nav>
<main id="content">
  <h1>今日推荐</h1>
  <a id="more" href="#content">重读</a>
</main>`, '给 main 添加 tabindex="-1"，然后点击跳过链接，再按 Tab。',
      ['<main id="content">', '<main id="content" tabindex="-1">'], ['main#content[tabindex="-1"]'],
      '哪个写法能让容器接受程序聚焦，又不进入常规 Tab 顺序？', ['tabindex="3"', 'tabindex="0"', 'tabindex="-1"'], 2,
      '负值可让元素接受程序聚焦，通常不参与顺序键盘导航。'),
    lesson('按钮、链接与可访问名称', 8,
      '链接用于前往某处，按钮用于发起操作。原生 button 已有焦点和键盘行为。只有图标的按钮需要给辅助技术提供名称，例如 aria-label="展开菜单"。',
      '页面中已存在一段说明时，可以用 aria-describedby 引用说明元素的 id。名称回答“这是什么”，说明补充“如何使用”。示例按钮用原生 reset 行为恢复表单。',
      '给 div 添加 role="button" 不会自动补齐键盘行为。能直接用原生控件时，先用原生控件。',
      `<form>
  <label for="topic">主题</label>
  <input id="topic" value="小说" aria-describedby="help">
  <button type="reset">↺</button>
  <p id="help">可输入喜欢的图书类型。</p>
</form>`, '给图标按钮添加 aria-label="重置主题"，改动输入后测试它的效果。',
      ['type="reset"', 'type="reset" aria-label="重置主题"'], ['button[type="reset"][aria-label="重置主题"]'],
      '按钮旁没有可用的文字标签时，怎样为它提供可访问名称？', ['设置 aria-label', '设置 class', '改变图标颜色'], 0,
      'aria-label 可以提供名称。若已有清楚的可见文字，通常使用那段文字即可。'),
    lesson('语言、日期与进度', 7,
      'lang 告诉工具应当用哪种语言朗读。time 让人看到熟悉的日期格式，datetime 则为程序提供标准化的时间值，比如 2027-05-16。',
      'progress 表达一个任务已经完成多少，value 表示当前值，max 表示总量。省略 value 表示进度暂时未知。已知范围的测量值如磁盘使用量更适合 meter。',
      '元素内部的后备文字不一定是控件的可访问名称，单独提供 label 更清楚。',
      `<p>共读 <span lang="en">The Sea</span></p>
<time datetime="2027-05-16">5 月 16 日</time>
<p><label for="read">已读页数</label></p>
<progress id="read" value="25" max="100"></progress>`, '把已读进度更新成 75 页，总页数仍是 100。',
      ['value="25"', 'value="75"'], ['progress[value="75"][max="100"]'],
      '在 progress 中，怎样表示进度未知？', ['value="0"', '不写 value', 'max="0"'], 1,
      '零表示已知进度为零。省略 value 才表示暂时不知道完成量。'),
  ]),
  chapter(5, '表单与输入校验', '收集数据，验证输入并模拟提交', [
    lesson('从输入框到提交数据', 9,
      'form 聚合一组要提交的控件。label 的 for 指向输入框 id，点击标签可以聚焦输入框。name 是提交数据的键，用户输入的内容是值。',
      '先用原始代码输入昵称并点击提交。输入框没有 name，结果会是空的。按练习添加 name 再提交一次，观察昵称怎样出现在结果中。预览区只在本地模拟提交。',
      'placeholder 会在输入后消失，不能替代可见标签。id 也不能替代提交时使用的 name。',
      `<form action="/join" method="post">
  <label for="nick">昵称</label>
  <input id="nick" placeholder="例如小墨">
  <button type="submit">提交</button>
</form>`, '给昵称框加入 name="nickname"，输入“小墨”后再次提交。',
      ['id="nick"', 'id="nick" name="nickname"'], ['form input#nick[name="nickname"]'],
      '哪项属性决定提交结果中的字段名？', ['id', 'placeholder', 'name'], 2,
      '例如 nickname=小墨 中的 nickname 就来自 name。'),
    lesson('单选、复选和分组', 9,
      'radio 用于单选，同一表单中同名的单选按钮组成一组。checkbox 可以独立选中多个。value 指定提交的值，checked 设置默认选中状态。',
      '用 fieldset 包裹相关问题，用 legend 提供整组的题目。把 input 放进 label 后，点击旁边文字也能切换选项。试试多次勾选，提交后查看结果。',
      '未勾选的复选框通常不出现在提交数据里。同名复选框提交时可能产生多个同名条目。',
      `<form>
  <fieldset>
    <legend>参与方式</legend>
    <label><input type="radio" name="mode" value="online" checked>线上</label>
    <label><input type="radio" value="local">现场</label>
  </fieldset>
  <label><input type="checkbox" name="notice" value="yes">提醒我</label>
  <button>提交</button>
</form>`, '让“现场”和“线上”使用同一个字段名 mode，确保两者互斥。',
      ['type="radio" value="local"', 'type="radio" name="mode" value="local"'], ['input[type="radio"][name="mode"][value="local"]'],
      '同一表单中的两个单选按钮为什么能互斥？', ['它们的 name 相同且非空', '它们的 id 相同', '它们颜色相同'], 0,
      '同名的 radio 属于同一组。每个选项可以有不同的 value。'),
    lesson('下拉菜单与多行文本', 8,
      'select 提供候选项，option 的文字给用户看，value 用于提交。selected 指定默认选项。长留言用 textarea，rows 表示建议显示多少行。',
      '首个选项的 value 设为空字符串，配合必填的单选下拉框，可以提示用户先选择。textarea 的初始内容写在开始标签和结束标签之间。',
      'rows 只改变初始高度，不限制字数。限制输入长度时要用 maxlength。',
      `<form>
  <label>场次
    <select name="session" required>
      <option value="">请选择</option>
      <option value="am">上午</option>
    </select>
  </label>
  <label>留言<textarea name="note" rows="2"></textarea></label>
  <button>提交</button>
</form>`, '在上午选项后加入“下午”，提交值设为 pm。',
      ['    </select>', '      <option value="pm">下午</option>\n    </select>'],
      ['select[name="session"] option[value="pm"]', '下午'],
      '给 textarea 填写默认留言要写在哪里？', ['value 属性里', '两个标签之间', 'rows 属性里'], 1,
      'textarea 使用元素内的文字作为初始值，placeholder 提供的是输入提示。'),
    lesson('必填项与数值范围', 9,
      'required 要求用户填写字段，type="email" 提供基本邮箱格式检查。type="number" 支持 min、max 和 step，可以限定人数和步长。',
      '先让邮箱为空提交，再尝试不完整的地址。修正后试着输入 0 或 6 人，观察浏览器阻止提交的顺序。为每个限制提供清楚的可见说明。',
      '前端约束用于即时反馈。真实服务端仍要重新验证收到的数据，邮箱格式通过也不能证明地址存在。',
      `<form>
  <label>邮箱<input name="email" type="email" required></label>
  <label>人数（1 到 5）<input type="number" name="count"
    min="1" step="1" required></label>
  <button>提交</button>
</form>`, '为人数补上最大值 5，试着提交 6，观察校验提示。',
      ['min="1"', 'min="1" max="5"'], ['input[name="count"][type="number"][min="1"][max="5"][required]'],
      '哪一组属性直接限制数值上下界？', ['minlength 和 maxlength', 'size 和 width', 'min 和 max'], 2,
      'min 和 max 限定数值范围。minlength 和 maxlength 针对文本长度。'),
    lesson('格式提示与模式校验', 9,
      '有前导零的编号应当作为文本输入。inputmode="numeric" 提示移动设备使用数字键盘。pattern 定义输入值需要匹配的模式，二者作用不同。',
      '模式 [0-9]{4} 表示四个十进制数字，整个输入都要符合。required 负责处理空值。autocomplete 可提供表单字段含义，例如 name、email 或 one-time-code。',
      'pattern 不需要首尾斜杠。只给出模式仍不容易理解，要在旁边写出格式和例子。',
      `<form>
  <label for="code">四位入场码</label>
  <input id="code" name="ticket" type="text"
    inputmode="numeric" required aria-describedby="tip">
  <small id="tip">例如 0037</small>
  <button>核对</button>
</form>`, '给输入框添加 pattern="[0-9]{4}"，分别试填 37 和 0037。',
      ['inputmode="numeric"', 'inputmode="numeric" pattern="[0-9]{4}"'], ['input#code[pattern="[0-9]{4}"]'],
      '设置 inputmode="numeric" 能保证输入全是数字吗？', ['不能，它只是键盘提示', '能，会自动拦截字母', '能，会去掉开头的零'], 0,
      '键盘提示不代替校验。此处用 pattern 验证内容，用文本类型保留前导零。'),
    lesson('GET、POST 和可提交的控件', 10,
      'action 指明接收地址。GET 通常把表单数据放进查询字符串，适合搜索。POST 通常把数据放进请求体，适合提交报名等操作。这里的操作都只生成本地回显。',
      '禁用的 disabled 控件不会随表单提交。支持 readonly 的文本控件可以只读且保留提交值。表单中的普通操作按钮应显式写 type="button"，避免它默认触发提交。',
      'POST 本身不提供加密。练习请使用虚构信息，真实站点应使用 HTTPS 并在服务端处理数据。',
      `<form method="get" action="/books">
  <label>类型<input name="kind" value="前端" disabled></label>
  <label>关键词<input name="q" value="HTML"></label>
  <button type="submit">搜索</button>
</form>`, '把类型输入框改为只读并保留提交值，比较两次搜索的结果。',
      ['disabled', 'readonly'], ['input[name="kind"][readonly]:not([disabled])'],
      '哪个字段会出现在原始示例的提交结果里？', ['kind 和 q', '只有 q', '只有 kind'], 1,
      '原始示例的 kind 被禁用。改为 readonly 后，它才会和 q 一起提交。'),
  ]),
  chapter(6, '实战：活动报名页', '从文档骨架到可用的报名页面', [
    lesson('规划读书会页面', 10,
      '现在做一张海风读书会活动页。访客需要先了解活动，再查看日程，最后报名。先在 header 里提供三个入口，main 中按同一顺序设置分区，页脚负责返回顶部。',
      '先从标题和导航读一遍页面，再逐项测试页内链接。每节都提供独立的阶段起点，你在前一节的修改会留在那节的草稿中，可以随时回看。',
      '复制分区时要一起改标题和 id。页面上每个 id 只能出现一次。',
      eventPage(about, '<section id="schedule"><h2>日程</h2></section>', '<section><h2>报名</h2></section>'),
      '为报名分区补上 id="signup"，让导航的第三个链接有目标。',
      ['<section><h2>报名', '<section id="signup"><h2>报名'], ['main section#signup > h2', '报名'],
      '导航的 href="#signup" 会寻找哪个元素？', ['class="signup"', 'name="signup" 的任意元素', 'id="signup"'], 2,
      '片段标识符可以定位具有对应 id 的分区。'),
    lesson('添加海报与日期', 9,
      '把活动时间放在首屏，使用 time 同时表达给读者和程序看的日期。配图补充环境氛围，标题和时间仍保留为可选择的文字。',
      '把配图放在活动介绍标题与正文之间。sun.svg 的宽高比是 2 比 1，设置宽 210 高 105 就能预留合适的空间。试试缩窄预览区。',
      '不要只在海报上写日期。图片加载失败时，读者仍应能读到关键信息。',
      eventPage(about, schedule, signup),
      '在介绍分区的标题后插入 sun.svg，替代文字为「海上日出」，宽高分别为 210 和 105。',
      ['  <p>共读', '  ' + photo + '\n  <p>共读'], ['#about > h2 + img[src="sun.svg"][alt="海上日出"][width="210"][height="105"]'],
      '如何让机器读取五月十六日这个日期？', ['使用 time 和 datetime', '把日期画进图片', '把日期放在 class 中'], 0,
      'time 的 datetime 提供标准格式，正文可以用自然的本地日期写法。'),
    lesson('编写日程表', 9,
      '日程中每个主题都对应一个时间，适合用两列表格。caption 标明场次，thead 提供列名，tbody 的每一行表示一项活动。',
      '沿用第一行的结构，左侧时间为行头，右侧主题为数据单元格。滚动到预览中的日程区，比较两行的对齐和阅读顺序。',
      '不要把第二项活动放在表头行里，也不要靠空格模拟两列。',
      eventPage(aboutWithPhoto, schedule, signup),
      '在 tbody 末尾补一行“09:30 共读”，把时间设为 scope="row" 的行头。',
      ['    </tbody>', '      ' + talk + '\n    </tbody>'], ['#schedule tbody tr:nth-child(2):has(th[scope="row"] + td)', '09:30共读'],
      '新增的日程记录放在哪个部分？', ['thead', 'tbody', 'caption'], 1,
      'tbody 组织每一条活动记录。thead 中的时间和主题是各列的名称。'),
    lesson('完成报名表单', 10,
      '活动报名只收集必要的信息。昵称用于现场称呼，邮箱用于接收通知。每个字段都提供可见标签，给邮箱框选择合适的输入类型。',
      '在表单末尾的按钮之前添加标签与输入框。标签的 for 对应 id，name 决定提交字段，required 表明不能留空。先输入不完整的邮箱，再用 reader@example.com 测试。',
      '预览会展示模拟提交的内容，不会发送报名信息或邮件。正式发布需要接收数据的服务。',
      eventPage(aboutWithPhoto, fullSchedule, signup),
      '在提交按钮前添加标签和必填邮箱框。使用 id="mail" 和 name="email"，让标签指向 mail。',
      ['    <button type="submit"', '    ' + email + '\n    <button type="submit"'],
      ['#signup form:has(label[for="mail"]) input#mail[name="email"][type="email"][required]'],
      '为什么要同时提供 id 和 name？', ['为了重复显示两次', '为了自动加密邮箱', '分别关联标签和标识提交字段'], 2,
      'id 让 label 可以关联控件，name 是发送给接收方的字段名。'),
    lesson('补充常见问题', 9,
      '把次要信息收进 details，让想了解细节的读者主动展开。每个 summary 用完整的问题作为文字，避免出现多个意思不明的“查看更多”。',
      '先用鼠标检查第一个问答，再用 Tab 移动到摘要并按回车。把新问题放进同一个 section，作为并列的第二项。两个问答应该可以独立展开。',
      '不要把第二个 details 错误地放在第一个 details 内，否则第一项收起时第二项也看不到。',
      eventPage(aboutWithPhoto, fullSchedule, fullSignup, faq),
      '在常见问题里再加一个独立的 details，摘要写「费用是多少？」，正文写「免费参加。」',
      ['</details>', '</details>\n  <details>\n    <summary>费用是多少？</summary>\n    <p>免费参加。</p>\n  </details>'],
      ['#faq > details + details:has(> summary:first-child):has(> p)', '费用是多少？免费参加。'],
      '让两个问题独立显示，应该采用哪种结构？', ['并列的两个 details', '第二个嵌套在第一个里面', '只保留两个 summary'], 0,
      '并列的 details 可以各自控制内容的展开与收起。'),
    lesson('整页联调与交付', 14,
      '最后把导航、介绍、日程、报名和问答放到同一个文件中。示例已带少量 CSS，控制阅读宽度、按钮颜色和表格间距。先关闭样式看内容的顺序，再恢复样式。',
      '从页面顶部开始只用键盘走一遍。逐个检查锚点，再用空表单、无效邮箱和有效示例值各试一次，最后展开问答并返回顶部。可以复制完整代码保存成 index.html，发布前还要替换演示图片路径并接好表单服务。',
      '练习区的图片和模拟提交由软件提供。复制到独立网页时，sun.svg 需要放在同目录或换成自己的图片。',
      eventPage(aboutWithPhoto, fullSchedule, fullSignup, faq.replace('</details>', '</details>\n  <details><summary>费用是多少？</summary><p>免费参加。</p></details>'))
        .replace('</head>', `  <style>
    body { max-width: 42rem; margin: auto; padding: 1rem; }
    nav { display: flex; flex-wrap: wrap; gap: 1rem; }
    img { max-width: 100%; height: auto; border-radius: 14px; }
    h1, h2 { color: #ce602e; }
    section { margin-block: 1.6rem; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: .5rem; border: 1px solid #bbb; }
    form { display: grid; gap: .6rem; }
    input, button { padding: .6rem; font: inherit; }
    button { background: #c44b20; color: white; border: 0; }
  </style>
</head>`),
      '在主导航末尾加上“常见问题”链接，指向 #faq。运行后检查四个入口和表单校验。',
      ['  </nav>', '    <a href="#faq">常见问题</a>\n  </nav>'],
      ['body:has(main #faq) header nav a[href="#faq"]', '常见问题'],
      '复制页面到自己的电脑发布前，还需要做什么？', ['再添加一个 body', '检查资源路径并连接真实报名服务', '把所有文字改成图片'], 1,
      'HTML 提供结构和原生交互，演示资源与本地回显不会替代实际文件和服务端。'),
  ]),
]

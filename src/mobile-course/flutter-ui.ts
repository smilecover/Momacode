import { chapter, flutter as f, app, screen as s, stateful as state } from './lab.ts'

export const ui = [
chapter(1, '启动与组件树', '从环境检查到 Material 主题', [
f('安装 SDK 与运行入口',17,
'先掌握 Dart 的类、命名参数和 Future。本课采用 Flutter 3.50.4 与独立 material_ui 包。安装相应的 Flutter 稳定版并把 bin 加入 PATH，运行 flutter doctor -v 核对工具链，flutter devices 查看可用目标。Windows 桌面需要 Visual Studio 的 C++ 桌面开发组件。',
'运行 flutter create --empty moma_lab，进入目录，把课程代码放到 lib/main.dart，执行 flutter run -d windows 或选择已连接设备。main 把根组件交给 runApp，MaterialApp 提供主题、文字方向和导航。',
'改 build 可以尝试热重载。修改 main 或初始化逻辑后通常要热重启，原生依赖变更需要重新构建。',
app(`const Scaffold(body: Center(child: Text('«Hello⇒你好，小墨»')))`),
'在第一屏显示指定问候语。','页面正中显示“你好，小墨”。','运行时按 r 热重载，按 R 热重启，比较有状态界面的变化。用 flutter analyze 检查项目。',
'哪个调用装入根组件？','runApp','setState','Navigator.pop','runApp 将根 Widget 接入视图。'),
f('Widget、Element 与渲染对象',19,
'Widget 是不可变配置，Element 表示树中实际挂载的位置。能够产生渲染对象的组件把尺寸计算与绘制交给 RenderObject。一次 build 会创建配置，框架再决定哪些位置可复用。',
'StatelessWidget 的 build 应从输入和上下文推导子树。把标签拆成独立组件，父层可以重复使用同一结构并传入不同参数。',
'不能假定 build 只执行一次。在里面直接写入文件或开始网络请求，重建时可能重复触发。',
s(`const BadgeText('海风')`,`class BadgeText extends StatelessWidget {
  final String title;
  const BadgeText(this.title, {super.key});
  @override
  Widget build(BuildContext context) =>
      Chip(label: Text(«'固定内容'⇒title»));
}`),
'让标签显示调用者传入的书名。','居中出现“海风”标签。','用 Column 放两个不同书名的标签。在 DevTools 中展开 Widget 树，查找对应位置。',
'哪个对象描述组件在树中的挂载位置？','Element','Color','TextStyle','Element 连接了不可变配置和实际挂载生命周期。'),
f('BuildContext 的查找方向',18,
'BuildContext 是树中某个位置的句柄。Theme.of、Navigator.of 等从这个位置向祖先查找。组件在自己返回的子树里新建的祖先，不会出现在自己的 context 上方。',
'用 Builder 获得 Theme 下方的上下文。读取局部主题后，系统知道这块文字依赖该主题，主题变化可触发相应重建。',
'不要长期缓存 BuildContext。跨越异步间隔后使用前应检查对应位置仍然 mounted。',
s(`Theme(
  data: ThemeData(colorSchemeSeed: Colors.teal),
  child: Builder(builder: (inner) {
    final color = Theme.of(«context⇒inner»).colorScheme.primary;
    return Text('局部主题', style: TextStyle(color: color, fontSize: 24));
  }),
)`),
'从内层上下文读取青绿色主题。','文字采用局部主题的主色。','移除 Builder，解释为什么外部 context 无法看到刚返回的 Theme。',
'Builder 为什么有用？','提供子树内的新位置','固定屏幕尺寸','阻止所有重建','查找能看到哪些祖先取决于起点。'),
f('Material 3 色彩角色',16,
'ColorScheme.fromSeed 根据种子色生成一组有用途的颜色。容器背景与前景应成对使用。Typography 与主题文本样式让页面遵循同一视觉层次。',
'在 Builder 里读取当前主题，用 copyWith 只覆盖需要调整的文字颜色。这样父层字体与用户字号仍能生效。',
'手写白色文字配浅色背景可能看不清。切换深色模式后也要检查对比度。',
s(`Builder(builder: (context) {
  final theme = Theme.of(context);
  final c = theme.colorScheme;
  return Card(
    color: c.primaryContainer,
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Text('本周阅读', style: theme.textTheme.titleLarge
          ?.copyWith(color: c.«primaryContainer⇒onPrimaryContainer»)),
    ),
  );
})`),
'为主色容器选择配套文字色。','色卡上清晰显示“本周阅读”。','切换 ThemeData 的 brightness，记录两个角色怎样一起变化。',
'primaryContainer 常与哪个角色配对？','onPrimaryContainer','shadow','surfaceTint','on 前缀表示用于对应背景上的内容。'),
f('拆分组件与回调契约',17,
'把展示组件设计为数据和回调的组合。上层决定做什么，下层决定如何呈现。VoidCallback 表达无参数、无返回值的动作。',
'把函数本身传给 onPressed。只有用户触发按钮时才调用它。用 Scaffold 下的 context 找到 ScaffoldMessenger 来展示结果。',
'onPressed 为 null 会禁用 Material 按钮。把回调写成调用表达式则可能在构建期间执行。',
s(`Builder(builder: (ctx) => ReadButton(onRead: () {
  ScaffoldMessenger.of(ctx).showSnackBar(
    const SnackBar(content: Text('开始阅读')),
  );
}))`,`class ReadButton extends StatelessWidget {
  final VoidCallback onRead;
  const ReadButton({super.key, required this.onRead});
  @override
  Widget build(BuildContext context) =>
      FilledButton(onPressed: «null⇒onRead», child: const Text('阅读'));
}`),
'将父层动作连接到按钮。','点击“阅读”后底部出现“开始阅读”。','把上层行为改成计数，保持 ReadButton 源码不变。',
'哪种值会禁用 FilledButton？','null 回调','空函数','const Text','按钮根据动作是否可用决定交互状态。'),
]),
chapter(2, '约束与响应式布局', '尺寸传递、弹性空间和断点', [
f('约束向下，尺寸向上',17,
'父级传下宽高范围，子级在可行范围选择尺寸，父级最后决定摆放位置。紧约束只允许一个尺寸，松约束允许在上限内自行决定。',
'外层 Center 给内部一定自由。ConstrainedBox 叠加最大宽度，SizedBox 的无限宽请求最终被有限上限夹住。组件只能收紧传来的限制。',
'在横向无界空间中请求无限宽可能报错。先检查上级提供的最大宽度。',
s(`ConstrainedBox(
  constraints: const BoxConstraints(maxWidth: «90⇒240»),
  child: const SizedBox(width: double.infinity, height: 56,
      child: ColoredBox(color: Colors.teal, child: Center(child: Text('阅读区')))),
)`),
'把内容宽度上限设为 240 逻辑像素。','宽窗口中出现宽 240 的色块，空间不足时继续收窄。','在外面再套宽 180 的 SizedBox，用布局检查器读取实际尺寸。',
'若父容器最大宽度只有 180，子组件能强制获得 240 吗？','不能','总能','设置颜色后能','最终尺寸必须满足父约束。'),
f('Row 溢出与 Expanded',17,
'Row 先布局非弹性孩子，再把剩余主轴空间按 flex 分配。长文字作为普通子项时可能按自身理想宽度布局，挤出右侧图标。',
'Expanded 让标题拿到剩余宽度。Text 现在有有限宽度，可以结合 maxLines 和 ellipsis 做出稳定截断。',
'Expanded 要位于 Flex、Row 或 Column 对应的父数据路径上。把 Padding 放在 Expanded 内部。',
s(`const Row(children: [
  Icon(Icons.book),
  «Center⇒Expanded»(child: Text('海风书房 · 关于星空与潮汐的漫长旅行笔记',
      maxLines: 1, overflow: TextOverflow.ellipsis)),
  Icon(Icons.chevron_right),
])`),
'固定两侧图标，标题占据剩余空间。','窄屏下标题以省略号结束，右箭头仍可见。','把 Expanded 换成 Flexible，使用短标题比较剩余空间。',
'为何单独设置 ellipsis 可能无效？','文字没有获得有限宽度','文字含中文','字号是偶数','截断需要已知可用空间。'),
f('Column 与可滚动剩余区',18,
'Column 的主轴是纵向。固定标题与可滚动正文共存时，先让父级提供有限高度，再把剩余部分交给 Expanded 中的 ListView。',
'列表的视口需要高度。Expanded 把 Column 留下的高度交给列表，这样标题保持可见，列表自己响应滚动。',
'如果再把整个 Column 放入纵向 SingleChildScrollView，剩余高度可能无界，无法分配非零 flex。',
s(`Column(children: [
  const Text('书架'),
  «Padding(padding: EdgeInsets.zero,⇒Expanded(»
    child: ListView.builder(
      itemCount: 50,
      itemBuilder: (_, i) => ListTile(title: Text('书籍 $i')),
    ),
  ),
])`),
'给列表分配剩余高度。','拖动到第 49 项时“书架”仍在顶部。','去掉 Expanded，阅读异常中关于垂直视口的第一条信息。',
'谁需要有限的视口高度？','纵向 ListView','字符串','颜色对象','视口按可见区域决定构建哪些子项。'),
f('Stack 定位与覆盖顺序',16,
'Stack 让多个子组件重叠，后画的内容会盖住前面的部分。非定位孩子参与 Stack 自身尺寸的确定，Positioned 再使用相对边距摆放浮层。',
'用 PositionedDirectional 的 end 适应不同文字方向。这里限制底图尺寸，让角标的坐标有清晰参照。',
'如果所有子项都定位且上级没有有限尺寸，Stack 可能无法决定自己的大小。',
s(`Stack(children: [
  Container(width: 200, height: 128, color: Colors.indigo.shade100),
  const PositionedDirectional(
    «start⇒end»: 8, top: 8, child: Chip(label: Text('新书')),
  ),
])`),
'将角标放到行尾一侧。','从左到右的界面中，角标位于右上方。','在外层 Directionality 中使用 rtl，比较 end 与 right。',
'Stack 的遮挡顺序通常由什么决定？','children 顺序','颜色饱和度','类名长度','后绘制的子项会覆盖先绘制的部分。'),
f('LayoutBuilder 与局部断点',18,
'MediaQuery.sizeOf 提供视图级别的尺寸，LayoutBuilder 提供当前位置的 BoxConstraints。同一台设备上，侧栏内的组件可能比屏幕窄很多。',
'根据局部约束在紧凑和宽版布局间切换。在断点上下分别测量，确保内容有足够宽度，而非按手机型号判断。',
'旋转、分屏与桌面拖动都会改变可用空间，不能只在 initState 计算一次。',
s(`LayoutBuilder(builder: (context, bounds) {
  final wide = bounds.maxWidth «>⇒>=» 560;
  return Wrap(spacing: 20, children: [
    if (wide) const Chip(label: Text('目录')),
    Text(wide ? '双栏阅读' : '单栏阅读'),
  ]);
})`),
'局部宽度恰好为 560 时启用宽布局。','可用宽度达到 560 后出现目录标签。','在外层添加 400 宽约束并扩大窗口，比较屏幕宽度与 bounds.maxWidth。',
'嵌入侧栏时优先看什么？','当前位置的约束','设备品牌','物理分辨率','子区域的可用空间决定内容是否放得下。'),
]),
chapter(3, '滚动与列表身份', '按需构建、网格、Sliver 和稳定键', [
f('长列表按需构建',16,
'ListView.builder 通过索引请求所需子项，通常只创建视口附近的内容。itemCount 限制合法索引，也有助于估算滚动范围。',
'展示编号从 1 开始，而构造器传入的索引从 0 开始。让数据访问保持零基，只在展示层转换。',
'builder 可能被重复调用，不能在其中累计曝光次数或发起重复请求。',
s(`ListView.builder(
  itemCount: 1000,
  itemBuilder: (context, index) {
    final n = index «+ 0⇒+ 1»;
    return ListTile(leading: const Icon(Icons.book), title: Text('第 $n 本'));
  },
)`),'修正首项和末项编号。','从第 1 本滚动到第 1000 本。','临时打印构建索引，对比刚打开和快速拖动时构建的范围。',
'itemCount 为 1000 时最后一个索引是？','999','1000','1001','最后的合法值是长度减一。'),
f('自适应网格',17,
'SliverGridDelegateWithMaxCrossAxisExtent 根据横轴可用空间与卡片宽度上限制定列数。窗口变化时无需手工计算每种设备的列数。',
'网格间距由 crossAxisSpacing、mainAxisSpacing 控制。childAspectRatio 描述横轴尺寸与主轴尺寸之比。图书封面可用偏窄的比例。',
'上限不能保证最小卡片宽度。大字号下仍要检查文字是否溢出。',
s(`GridView.builder(
  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
    maxCrossAxisExtent: «480⇒160», mainAxisSpacing: 8, crossAxisSpacing: 8,
    childAspectRatio: 0.8,
  ),
  itemCount: 20,
  itemBuilder: (_, i) => Card(child: Center(child: Text('卷 $i'))),
)`),'限制每个封面格子的最大横轴尺寸。','窗口变宽后增加列数，封面保持竖向。','改用固定列数代理，比较超宽窗口下的空白和卡片宽度。',
'竖向网格的横轴是什么？','水平方向','滚动方向','深度方向','横轴与主轴垂直。'),
f('Sliver 共享一个视口',19,
'CustomScrollView 用一组 Sliver 共同描述一条滚动轴。顶部区域可以随滚动收缩，正文继续按需构建，避免两个纵向滚动容器争夺手势。',
'普通 box 组件不能直接作为 slivers 元素。SliverToBoxAdapter 把单个普通组件接入 Sliver 布局协议。',
'不要用大量单项适配器代替长列表，连续同类内容可交给 SliverList.builder。',
app(`Scaffold(body: CustomScrollView(slivers: [
  const SliverAppBar(
    expandedHeight: 140, pinned: «false⇒true»,
    flexibleSpace: FlexibleSpaceBar(title: Text('海风书架')),
  ),
  const SliverToBoxAdapter(child: Divider()),
  SliverList.builder(itemCount: 60,
      itemBuilder: (_, i) => ListTile(title: Text('段落 $i'))),
]))`),'保持收起后的标题栏可见。','向上滚动时大标题收起，工具栏留在顶部。','组合 floating 与 pinned，记录反向短距离滚动时的变化。',
'如何加入普通 Divider？','使用 SliverToBoxAdapter','直接放进 slivers','改成 StatefulWidget','适配器衔接不同的布局协议。'),
f('稳定 Key 与重排',20,
'同级子项重排时，框架用组件类型与 key 判断能否复用 Element。带状态的输入框尤其依赖正确的身份，否则草稿可能停留在原来位置。',
'本例书名唯一，用 ValueKey 把输入框绑定到书名。先改第一行，再交换顺序，观察草稿是否跟随对应书籍。',
'排序会改变索引。每次 build 都创建 UniqueKey 则会强制丢弃旧状态。',
state(`final books = ['海风', '星河'];`,`return Column(mainAxisSize: MainAxisSize.min, children: [
  for (final name in books)
    TextFormField(key: ValueKey(«books.indexOf(name)⇒name»),
      initialValue: name, decoration: InputDecoration(labelText: name)),
  TextButton(onPressed: () => setState(() {
    books.add(books.removeAt(0));
  }), child: const Text('交换')),
]);`),'让草稿跟随书籍。','编辑“海风”后交换顺序，修改结果移到第二行。','改用可重复的书名和唯一编号，比较各自作为键的后果。',
'重排时应该把 Key 放在哪里？','参与同级重排的组件上','任意深层孙组件上','只放在根节点','框架在当前父节点下面匹配直接孩子。'),
f('ScrollController 的生命周期',18,
'控制器把回到顶部按钮与滚动位置连接起来。State 创建并负责释放它，避免每次 build 都丢失原连接。',
'调用 animateTo 前检查 hasClients。动画目标是滚动偏移，单位为逻辑像素。初次构建时列表可能还没有附着。',
'一个控制器连接多个列表时，依赖唯一 position 的读取可能失败。每条独立滚动区域要明确所有权。',
state(`final controller = ScrollController();
@override
void dispose() {
  controller.dispose();
  super.dispose();
}`,`return Column(children: [
  TextButton(onPressed: () {
    if (controller.hasClients) {
      controller.animateTo(«200⇒0», duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut);
    }
  }, child: const Text('回到顶部')),
  Expanded(child: ListView.builder(controller: controller, itemCount: 80,
      itemBuilder: (_, i) => ListTile(title: Text('章节 $i')))),
]);`),'滚动到起始偏移。','向下滚动后点击按钮，300 毫秒左右回到章节 0。','试用 jumpTo 做无动画版，观察未附着时的调用条件。',
'谁负责释放这个控制器？','创建它的 State','每个列表项','每次 build 的末尾','创建者掌握整个有效期。'),
]),
]

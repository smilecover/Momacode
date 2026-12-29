import { chapter, flutter as f, screen as s, stateful as state } from './lab.ts'

export const data = [
chapter(7, '状态管理与架构', '状态提升、监听范围和依赖注入', [
f('状态提升与单一来源',17,
'同一选择既决定开关位置，也决定列表展示。把选择保存在离两个消费者最近的共同父级，孩子接收值并通过回调提出修改。',
'过滤结果可由原始列表和开关推导。每次 build 根据两份输入生成，关闭筛选时仍有完整数据。大列表可按输入版本缓存计算。',
'把筛选结果写回唯一原始列表，会在取消筛选时丢掉被隐藏项目。',
state('bool onlyNew = false;',`const books = [('海', true), ('山', false)];
return Column(mainAxisSize: MainAxisSize.min, children: [
  SwitchListTile(title: const Text('只看新书'), value: onlyNew,
      onChanged: (v) => setState(() => onlyNew = v)),
  for (final (name, fresh) in books)
    if («onlyNew⇒!onlyNew» || fresh) Text(name),
]);`),'默认显示全部，打开开关只看新书。','初始两本，开启后仅剩海，关闭后恢复两本。','增加搜索词，让两个条件共同作用。不要额外保存第二份列表。',
'筛选结果适合如何管理？','由原始数据和条件推导','覆盖原始列表','每行维护自己的过滤开关','可推导数据减少同步工作。'),
f('ValueNotifier 局部监听',17,
'ValueNotifier 适合维护一个可替换值。ValueListenableBuilder 订阅它，并在 value 改变时重建局部子树。无需由整个页面调用 setState。',
'将不依赖计数的图标传给 child。每次 builder 被调用时复用这个 Widget，避免重复构造稳定部分。',
'直接修改 value 内部的 List 不会经过赋值比较。使用新列表或显式通知机制。',
state(`final count = ValueNotifier<int>(0);
@override
void dispose() {
  count.dispose();
  super.dispose();
}`,`return ValueListenableBuilder<int>(
  valueListenable: count,
  child: const Icon(Icons.add),
  builder: (_, n, icon) => FilledButton.icon(
    icon: icon, label: Text('$n 页'),
    onPressed: () => count.value «+= 0⇒+= 1»,
  ),
);`),'点击时更新被监听的值。','按钮数字逐次增加，图标通过 child 复用。','改成 ValueNotifier<List<int>>，对比原地 add 与赋值新列表。',
'原地修改列表为什么可能无通知？','没有通过 value 的赋值检查','列表没有元素','监听器只能读整数','通知依据新旧 value 的相等性。'),
f('ChangeNotifier 与模型方法',19,
'多个相关字段一起变化时，可以用方法封装业务操作。外部只读取派生数据，再通过命令请求变更。一个合法转换完成后通知一次。',
'ListenableBuilder 监听 ChangeNotifier。修改字段本身不会自动刷新，notifyListeners 会同步调用已注册监听者，实际界面随后按框架调度重建。',
'先校验上限再通知。无变化也频繁广播会扩大重建范围。',
state(`final model = ReaderModel();
@override
void dispose() {
  model.dispose();
  super.dispose();
}`,`return ListenableBuilder(listenable: model,
  builder: (_, child) => FilledButton(
    onPressed: model.next, child: Text('进度 \${model.page}/3'),
  ),
);`,'',`class ReaderModel extends ChangeNotifier {
  int _page = 0;
  int get page => _page;
  void next() {
    if (_page == 3) return;
    _page++;
    «// 通知观察者⇒notifyListeners();»
  }
}`),'在有效更改后发布一次通知。','连续点四次，进度到 3/3 后保持。','加一个监听计数，在第四次点击后断言只有三次通知。',
'哪个方法负责告知订阅者？','notifyListeners','dispose','build','模型显式发出变化信号。'),
f('InheritedWidget 传递依赖',20,
'InheritedWidget 把祖先配置传给深层消费者。dependOnInheritedWidgetOfExactType 除了查找，还记录当前节点对该配置的依赖。',
'祖先被新实例替换时，updateShouldNotify 比较新旧值。尽量只在有意义的字段变化时通知。示例让固定的 const 子树依靠环境更新。',
'使用上层 context 会找不到刚插入的节点。必需依赖可清晰断言，选配依赖则提供后备值。',
state('bool short = false;',`return Column(mainAxisSize: MainAxisSize.min, children: [
  ShelfScope(short, child: const Caption()),
  Switch(value: short, onChanged: (v) => setState(() => short = v)),
]);`,'',`class ShelfScope extends InheritedWidget {
  final bool compact;
  const ShelfScope(this.compact, {super.key, required super.child});
  @override
  bool updateShouldNotify(ShelfScope oldWidget) =>
      oldWidget.compact «==⇒!=» compact;
}
class Caption extends StatelessWidget {
  const Caption({super.key});
  @override
  Widget build(BuildContext context) {
    final data = context.dependOnInheritedWidgetOfExactType<ShelfScope>()!;
    return Text(data.compact ? '简' : '完整模式');
  }
}`),'在 compact 变化时通知依赖方。','开关切换时，标题在完整模式和简称间切换。','让两个消费者读取不同字段，讨论是否值得拆成两个 Scope。',
'哪个调用会登记依赖？','dependOnInheritedWidgetOfExactType','print','Navigator.pop','登记关系后环境变化才会通知该位置。'),
f('Repository 与视图模型',20,
'仓库提供业务数据，屏蔽具体来源。视图模型把原始数据变为可展示状态，Widget 负责布局和用户事件。构造器注入让测试可以传入固定仓库。',
'使用接口约定只读数据，视图层无需知道来源是内存还是缓存。复杂应用可在仓库内部组合多个服务。',
'在 build 内创建持有网络连接或订阅的对象会模糊资源归属。示例仅构造无副作用的值。',
s(`Text(ShelfViewModel(const MemoryBooks()).label)`,`abstract interface class Books {
  List<String> read();
}
class MemoryBooks implements Books {
  const MemoryBooks();
  @override
  List<String> read() => ['海风', '星河'];
}
class ShelfViewModel {
  final «MemoryBooks⇒Books» source;
  ShelfViewModel(this.source);
  String get label => '共 \${source.read().length} 本';
}`),
'让视图模型接受任意 Books 实现。','显示共 2 本。替换为空仓库后能展示 0 本。','创建抛出异常的测试仓库，为视图模型增加错误和重试状态。',
'测试替身从哪里传入？','构造器参数','全局改写 SDK','修改 Widget 内部文本','显式依赖可以独立替换。'),
]),
chapter(8, '异步界面与数据流', '请求缓存、重试、流和后台解析', [
f('FutureBuilder 与请求缓存',18,
'FutureBuilder 根据异步快照选择加载、失败或成功界面。把 Future 保存到 State，使父层的普通重建不会重新发出请求。',
'模拟函数记录请求次数，点刷新布局只触发 build。真实依赖随外部参数变化时，在 didUpdateWidget 判断是否需要替换 Future。',
'快照到达顺序受调度影响。不要依赖每一帧都能看到 waiting，也不要在 builder 中执行副作用。',
state(`int calls = 0;
Future<String> load() async => '第 \${++calls} 次请求';
late final Future<String> cached = load();`,`return Column(mainAxisSize: MainAxisSize.min, children: [
  FutureBuilder<String>(future: «load()⇒cached», builder: (_, snap) {
    if (snap.hasError) return const Text('无法加载');
    return Text(snap.data ?? '加载中');
  }),
  TextButton(onPressed: () => setState(() {}), child: const Text('刷新布局')),
]);`),'在 State 周期内复用同一 Future。','点击三次刷新布局，仍显示第 1 次请求。','改为可以显式重试的缓存，区分重建与重新加载。',
'为什么不在每次 build 里创建请求？','无关重建也会重复发起','Future 不可复用','build 不能返回 Widget','缓存把任务生命周期从布局刷新中分离。'),
f('失败状态与显式重试',19,
'用依赖注入模拟一次失败再成功，不需要不稳定的网络。把失败、空列表和普通结果分别展示，用户能知道下一步可做什么。',
'重试时创建新的 Future 并触发重建。快照可能暂时保留上一份错误，先判断连接是否完成，可以避免重试时仍显示旧提示。',
'单纯 setState 不会改变已经失败的 Future。避免在错误分支自动无限重试。',
state(`int calls = 0;
Future<List<String>> fetch() async {
  if (++calls == 1) throw Exception('offline');
  return ['海风'];
}
late Future<List<String>> job = fetch();`,`return FutureBuilder<List<String>>(future: job, builder: (_, snap) {
  if (snap.connectionState != ConnectionState.done) {
    return const Text('加载中');
  }
  if (snap.hasError) {
    return FilledButton(onPressed: () => setState(() { «// 重新加载⇒job = fetch();»
    }), child: const Text('重试'));
  }
  final items = snap.requireData;
  return Text(items.isEmpty ? '暂无书籍' : items.join(','));
});`),'重试按钮替换失败的任务。','第一次显示重试，点击后显示海风。','返回空数组，验证显示空状态。模拟连续失败，记录按钮是否恢复可点。',
'如何让已失败的 Future 重新执行？','创建新任务','重复读取 error','清空输入框','Future 的完成状态不会逆转。'),
f('处理搜索响应竞态',20,
'输入变化会触发不同耗时的查询。防抖可以减少任务数量，但已经发出的任务仍可能乱序完成。把请求序号与 mounted 一起检查。',
'本例让第一条慢、第二条快。两次操作相隔不足半秒时，晚到的第一条结果会威胁第二条。提交前拒绝过期结果。',
'错误分支与 loading 复位也要遵守相同的序号规则。',
state(`int version = 0;
String label = '选择请求';
Future<void> search(String word, int ms) async {
  final id = ++version;
  await Future<void>.delayed(Duration(milliseconds: ms));
  if (!mounted || «id > version⇒id != version») return;
  setState(() => label = word);
}`,`return Column(mainAxisSize: MainAxisSize.min, children: [
  Text(label),
  TextButton(onPressed: () => search('旧结果', 600), child: const Text('慢请求')),
  TextButton(onPressed: () => search('新结果', 50), child: const Text('快请求')),
]);`),'只允许最后一次请求更新界面。','先慢后快，等一秒后仍显示新结果。','颠倒点击顺序，确认结果取决于最后一次操作，和耗时无关。',
'只做 mounted 检查足够吗？','不够，旧任务也可能仍挂载','足够','会取消前一个请求','页面存在和意图是否最新是两件事。'),
f('StreamBuilder 显示进度',18,
'StreamBuilder 负责订阅流并把快照传给 builder。进度事件可以比屏幕帧来得快，视图只需要呈现当前值。逐条记账等工作应在业务层完成。',
'把流存在 State 中，由 StreamBuilder 管理订阅。初始值提供第一帧，连接状态 done 表示流结束。这里把 0 到 4 映射到进度条。',
'LinearProgressIndicator 的确定进度使用 0 到 1。直接传百分数会让进度过早到顶。',
state(`late final events = Stream<int>.periodic(
    const Duration(milliseconds: 300), (i) => i + 1).take(4);`,`return StreamBuilder<int>(
  stream: events, initialData: 0,
  builder: (_, snap) {
    final n = snap.data ?? 0;
    return Column(mainAxisSize: MainAxisSize.min, children: [
      LinearProgressIndicator(value: n / «100⇒4»),
      Text('$n / 4'),
    ]);
  },
);`),'将第四次事件映射为完整进度。','每 300 毫秒推进四分之一，最终显示 4 / 4。','模拟错误事件并添加可恢复提示。检查提前离开时订阅释放。',
'为什么不在 builder 里累计总事件数？','框架可能只构建快照子序列','Stream 只允许一个数据','整数不可相加','显示帧与事件到达并非一一对应。'),
f('compute 与 JSON 解析',20,
'收到大响应后，JSON 解码和逐条校验可能阻塞界面。原生平台的 compute 能把适合传递的输入交给另一个 isolate，Web 上则运行在当前事件循环。',
'本例用短字符串演示函数边界，点击时才触发。先测量解析耗时和传输成本，再决定是否值得拆分。业务错误应转为可见结果。',
'避免把 context、控制器或平台句柄传给工作函数。传原始文本，返回易传输的值。',
state("String result = '解析';",`return FilledButton(onPressed: () async {
  final count = await compute(countBooks, '[1,2,3]');
  if (mounted) setState(() => result = '$count 条');
}, child: Text(result));`,`import 'dart:convert';
import 'package:flutter/foundation.dart';`,`int countBooks(String raw) {
  final data = jsonDecode(raw) as List;
  return data.«length - 1⇒length»;
}`),'返回实际条目数。','点击解析后显示 3 条。','给坏 JSON 加异常处理，用 DevTools 对比一万项同步解析和 compute。',
'在 Web 中能依赖 compute 创建新 isolate 吗？','不能','一定可以','仅在调试时可以','Web 的执行策略与原生平台不同。'),
]),
chapter(9, '动画与自定义绘制', '过渡曲线、控制器与重绘条件', [
f('隐式属性动画',17,
'AnimatedContainer 在同一状态位置收到新配置时，自动对可插值属性做过渡。改变的是目标值，控制器由组件维护。',
'duration 描述从旧值到新值的总时间，curve 改变时间与插值比例的映射。被打断时可从当前显示状态过渡到新目标。',
'如果每次给它一个新 Key，会破坏旧状态，失去从旧值过渡的依据。',
state('bool open = false;',`return Column(mainAxisSize: MainAxisSize.min, children: [
  AnimatedContainer(
    duration: const Duration(milliseconds: «0⇒300»),
    curve: Curves.easeOut,
    width: open ? 180 : 70, height: 50,
    color: open ? Colors.teal : Colors.indigo,
  ),
  TextButton(onPressed: () => setState(() => open = !open),
      child: const Text('展开或收起')),
]);`),'为尺寸和颜色设置 300 毫秒过渡。','点击后色块在两种宽度和颜色间平滑切换。','快速连续点击，并换为 linear，比较中断时的连续性。',
'谁维护隐式动画的控制器？','动画组件内部','路由栈','网络层','外部只需提交目标配置。'),
f('AnimatedSwitcher 与身份',18,
'AnimatedSwitcher 通过新旧孩子可否复用判断是否切换。两个 Text 类型相同且没有不同的键，通常只更新内容，无法看到期待的淡入淡出。',
'给显示内容加 ValueKey，让每个数字代表不同身份。旧孩子退场期间可能与新孩子共存，测试时要考虑中间帧。',
'每次 build 都生成随机键会让无关重建也播放动画。',
state('int n = 0;',`return Column(mainAxisSize: MainAxisSize.min, children: [
  AnimatedSwitcher(
    duration: const Duration(milliseconds: 350),
    child: Text('$n', key: ValueKey(«0⇒n»), style: const TextStyle(fontSize: 36)),
  ),
  FilledButton(onPressed: () => setState(() => n++), child: const Text('下一页')),
]);`),'仅当页码改变时切换孩子身份。','点击下一页，旧页码淡出，新页码淡入。','连续点三次，用慢动画观察离场孩子数量。',
'相同类型的 Text 如何让切换器识别更换？','使用不同的 Key','调整父组件颜色','改成 const','类型和键共同参与 canUpdate 判断。'),
f('显式动画与 Ticker',20,
'需要暂停、反向或按进度控制时，使用 AnimationController。SingleTickerProviderStateMixin 为一个 ticker 提供 vsync，使它按帧回调。',
'RotationTransition 订阅动画值，turns 的单位是圈。控制器区间为 0 到 1，用 Tween 把它映射到四分之一圈。',
'控制器必须释放。持续动画的测试不要无条件 pumpAndSettle，应推进明确的帧时间。',
state(`late final ctrl = AnimationController(
  vsync: this, duration: const Duration(milliseconds: 500),
);
@override
void dispose() {
  ctrl.dispose();
  super.dispose();
}`,`return Column(mainAxisSize: MainAxisSize.min, children: [
  RotationTransition(turns: Tween<double>(begin: 0, end: «1⇒0.25»).animate(ctrl),
      child: const Icon(Icons.arrow_upward, size: 48)),
  TextButton(onPressed: () => ctrl.forward(from: 0), child: const Text('旋转')),
]);`).replace('extends State<Demo> {','extends State<Demo> with SingleTickerProviderStateMixin {'),
'让箭头顺时针转 90 度。','点击旋转，约半秒后箭头指向右侧。','增加 reverse 按钮，观察中途反向所需的时间。',
'vsync 的作用是什么？','提供与帧调度关联的 ticker','自动安装依赖','缓存图片','控制器依靠 ticker 推进时间。'),
f('CustomPainter 与画布',20,
'CustomPaint 提供一块有尺寸的画布。绘制方法接收 Canvas 和实际 Size，原点在左上，横坐标向右、纵坐标向下。用比例计算坐标可以适应不同尺寸。',
'本例按已读比例画进度线。新的 painter 到来时，shouldRepaint 比较所有影响绘制的字段。同一尺寸下数据变化应请求重画。',
'返回 false 不意味着永远不会 paint，尺寸改变等原因仍可能触发。不要在绘制中修改应用状态。',
state('double ratio = 0.25;',`return Column(mainAxisSize: MainAxisSize.min, children: [
  CustomPaint(size: const Size(220, 20), painter: ProgressPaint(ratio)),
  Slider(value: ratio, onChanged: (v) => setState(() => ratio = v)),
]);`,'',`class ProgressPaint extends CustomPainter {
  final double ratio;
  ProgressPaint(this.ratio);
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = Colors.teal..strokeWidth = 8;
    final y = size.height / 2;
    canvas.drawLine(Offset(0, y), Offset(size.width * ratio, y), paint);
  }
  @override
  bool shouldRepaint(ProgressPaint oldDelegate) =>
      oldDelegate.ratio «==⇒!=» ratio;
}`),'进度变化时重新绘制。','拖动滑块，青色线段长度随比例变化。','补上背景轨道，加入颜色参数并更新 shouldRepaint。',
'画布的实际宽度从哪里取得？','paint 收到的 Size','设备物理宽度','屏幕对角线','绘制使用当前组件的局部尺寸。'),
f('减少动态效果',17,
'系统可以表达减少动画的偏好。通过 MediaQuery.disableAnimationsOf 读取并订阅变化，在减少动画时直接切换到目标，同时保持交互结果不变。',
'使用 Builder 获取 MaterialApp 下方的上下文。测试可以注入 MediaQueryData，不必依赖测试机器的系统设置。',
'动画不能成为告知状态变化的唯一手段。用文字或语义同步说明开关状态。',
state('bool wide = false;',`final reduce = MediaQuery.disableAnimationsOf(context);
return Column(mainAxisSize: MainAxisSize.min, children: [
  AnimatedContainer(duration: reduce ? «const Duration(seconds: 1)⇒Duration.zero»
      : const Duration(milliseconds: 250),
      width: wide ? 160 : 60, height: 24, color: Colors.teal),
  TextButton(onPressed: () => setState(() => wide = !wide),
      child: Text(wide ? '已展开' : '已收起')),
]);`),'尊重减少动画的系统偏好。','普通模式有过渡，减少动画时直接达到目标，文字相同。','在组件测试中包一层禁用动画的 MediaQuery，再比较第一帧宽度。',
'减少动画时应保留什么？','功能和最终状态','强制转场','更长的等待时间','视觉偏好不应阻碍完成操作。'),
]),
]

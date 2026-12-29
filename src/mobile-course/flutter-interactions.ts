import { chapter, flutter as f, screen as s, stateful as state } from './lab.ts'

export const interactions = [
chapter(4, '状态与生命周期', '重建、依赖更新与资源释放', [
f('State 与 setState',16,
'StatefulWidget 仍然是不可变配置。可变数据放在配套 State 中，只要同一位置能复用，重新构建配置就能继续使用已有状态。',
'setState 的回调同步执行，然后请求一次重建。把值存在 build 局部变量里，下一次重建就会丢失。业务耗时操作应放在回调外。',
'在回调中返回 Future 会造成执行边界含混。先 await，再同步提交状态。',
state('int page = 0;',`return FilledButton(
  onPressed: () => «page++⇒setState(() => page++)»,
  child: Text('已读 $page 页'),
);`),'让点击结果即时显示。','连续点三次，显示已读 3 页。','在 build 中记录日志，连续调用两次 setState，比较修改次数和构建次数。',
'计数应保存在什么位置？','State 字段','build 的局部初值','不可变 Widget 的可变字段','State 可以跨多次构建保留数据。'),
f('initState 与 dispose 配对',18,
'initState 在 State 初次插入树时运行一次，适合创建定时器。dispose 表示该状态永久移除，应主动解除资源连接。',
'定时器回调会在后续事件中执行。停止计时和页面退出是两条退出路径，两处都要取消任务。取消 Timer 可以重复调用。',
'只检查 mounted 会让定时器继续持有引用。能够取消时应停止事件源。',
state(`int seconds = 0;
late final Timer timer;
@override
void initState() {
  super.initState();
  timer = Timer.periodic(const Duration(seconds: 1), (t) {
    setState(() => seconds++);
    if (seconds == 3) t.cancel();
  });
}
@override
void dispose() {
  «// 提前退出时也要停止⇒timer.cancel();»
  super.dispose();
}`,`return Text('阅读 $seconds 秒');`,`import 'dart:async';`),
'补全提前离开页面的清理逻辑。','每秒更新，显示 3 秒后停止。中途移除组件不会继续回调。','在测试里 pump 一秒后替换根组件，再推进两秒，检查是否存在遗留定时器。',
'为什么不能在 build 里启动周期定时器？','每次重建都可能新增一个','它只能运行一次','回调不能访问 State','初始化和释放应匹配同一资源生命周期。'),
f('didUpdateWidget 与外部输入',20,
'父级传入新配置时，如果类型和键保持一致，子级 State 会继续使用。didUpdateWidget 同时提供旧配置和当前 widget，可同步依赖输入的本地缓存。',
'示例允许手工加页。当父级切换到另一本书时重置进度，普通父级刷新不覆盖用户修改。该钩子之后框架还会 build。',
'若只展示父级传来的值，可以直接读取 widget 属性。复制到状态后就必须明确冲突策略。',
state('String book = "海";',`return Column(mainAxisSize: MainAxisSize.min, children: [
  Reader(book),
  TextButton(onPressed: () => setState(() => book = '山'),
      child: const Text('切换到山')),
]);`,'',`class Reader extends StatefulWidget {
  final String name;
  const Reader(this.name, {super.key});
  @override
  State<Reader> createState() => _ReaderState();
}
class _ReaderState extends State<Reader> {
  int page = 0;
  @override
  void didUpdateWidget(Reader oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.name «==⇒!=» widget.name) page = 0;
  }
  @override
  Widget build(BuildContext context) => FilledButton(
    onPressed: () => setState(() => page++),
    child: Text('\${widget.name} 第 $page 页'),
  );
}`),'仅在书名切换时归零。','给海加两页，切换到山后从 0 开始。再次切换到同名书保留进度。','改用 ValueKey(book) 重建整个子状态，说明两种方案丢弃的数据范围。',
'配置更新后为什么无需在这里再 setState？','框架随后会调用 build','State 被永久移除','名称一定不变','该生命周期阶段已经在更新路径上。'),
f('依赖变化与 MediaQuery',18,
'通过 MediaQuery.sizeOf 读取尺寸，会订阅对应的环境信息。依赖发生变化时，didChangeDependencies 可能再次运行，适合更新依赖环境的派生资源。',
'这个例子刻意展示生命周期。若只计算一次简单的宽窄标记，在 build 中直接读取通常更容易维护。',
'initState 不能依靠祖先建立这样的继承依赖。昂贵初始化还需检查依赖值是否真正变化。',
state(`late bool wide;
@override
void didChangeDependencies() {
  super.didChangeDependencies();
  wide = MediaQuery.sizeOf(context).«height⇒width» >= 600;
}`,`return Text(wide ? '宽屏' : '窄屏');`),
'根据视图宽度选择显示模式。','横向改变视图宽度，600 逻辑像素处切换提示。','用同样宽度但不同高度的窗口测试，比较 LayoutBuilder 可见的范围。',
'依赖变化时可能重复触发哪个钩子？','didChangeDependencies','initState','createState 只是因为依赖变化','继承依赖改变会通知依赖方。'),
f('异步间隔后的 mounted',18,
'按下按钮后可能在任务完成前离开。Future 完成时原来的 State 可能已被释放。先检查 mounted，再决定能否更新页面。',
'如果后面调用的是某个局部 BuildContext 上的导航，检查对应的 context.mounted。不同节点的挂载状态不能互相代替。',
'mounted 只说明节点仍有效，无法保证响应仍是用户最新选择。并发搜索还需要版本判断。',
state(`String label = '读取';
Future<void> load() async {
  await Future<void>.delayed(const Duration(milliseconds: 300));
  if («mounted⇒!mounted») return;
  setState(() => label = '已读');
}`,`return FilledButton(onPressed: load, child: Text(label));`),
'仅在页面已卸载时提前结束。','停留 300 毫秒后显示已读；提前离开时不会提交更新。','把延迟改为两秒，快速切换路由，并记录 dispose 与完成顺序。',
'mounted 能防止哪类错误？','释放后继续 setState','同一页面旧响应覆盖新响应','输入为空','它描述挂载生命周期。'),
]),
chapter(5, '表单与无障碍', '校验、焦点、手势和语义树', [
f('控制器与文本变更',17,
'TextEditingController 同时持有文字、选区与输入法合成区。只需要响应变化时可用 onChanged，若要在按钮点击时读取或清空输入则使用控制器。',
'把控制器放在 State 中并在 dispose 释放。保存时 trim 只修改本次取出的字符串，避免在中文输入过程中反复改写合成区。',
'build 中创建新控制器可能重置光标并丢失草稿。',
state(`final input = TextEditingController();
String saved = '';
@override
void dispose() {
  input.dispose();
  super.dispose();
}`,`return Column(mainAxisSize: MainAxisSize.min, children: [
  TextField(controller: input, decoration: const InputDecoration(labelText: '书名')),
  FilledButton(onPressed: () => setState(() => saved = input.text«⇒.trim()»),
      child: const Text('保存')),
  Text('《$saved》'),
]);`),'去除保存结果两端空白。','输入带空白的书名，保存后书名号内只保留正文。','用 onSubmitted 复用同一保存函数，确保回车和点击一致。',
'何时释放控制器？','拥有它的 State 销毁时','每次输入字符时','每次 build 后','控制器生命周期应覆盖整个输入过程。'),
f('Form 与字段验证',18,
'Form 将多个字段组织为一次提交。GlobalKey 持续指向该表单的 State，调用 validate 会运行各个 validator，并把错误显示到对应输入框。',
'validator 返回 null 表示通过，返回字符串表示错误。数字键盘只是输入提示，粘贴的内容仍需解析并检查范围。',
'每次 build 重建 GlobalKey 会让框架失去原有表单身份。',
state(`final key = GlobalKey<FormState>();`,`return Form(key: key, child: Column(mainAxisSize: MainAxisSize.min, children: [
  TextFormField(
    decoration: const InputDecoration(labelText: '总页数'),
    keyboardType: TextInputType.number,
    validator: (s) {
      final n = int.tryParse(s ?? '');
      return n == null || n «<⇒<=» 0 ? '请输入正整数' : null;
    },
  ),
  FilledButton(onPressed: () => key.currentState!.validate(),
      child: const Text('校验')),
]));`),'拒绝零页书籍。','输入 0 后点校验出现错误，改为 1 再校验，错误消失。','加入已读页数字段，在提交时检验两者关系。',
'验证成功应该返回什么？','null','空字符串','true','非空的错误值仍表示校验失败。'),
f('焦点移动与键盘动作',17,
'FocusNode 表示可持久追踪的焦点位置。TextInputAction.next 请求输入法呈现下一项动作，onSubmitted 里可以显式移动到指定字段。',
'焦点对象与文本值职责分开。切换焦点不应该丢掉第一项输入。最后一项可用 done 并收起键盘。',
'实体键盘的 Tab 顺序还受焦点遍历策略影响，需独立检查。',
state(`final second = FocusNode();
@override
void dispose() {
  second.dispose();
  super.dispose();
}`,`return ListView(shrinkWrap: true, children: [
  TextField(textInputAction: TextInputAction.next,
      onSubmitted: (_) => second.«unfocus⇒requestFocus»(),
      decoration: const InputDecoration(labelText: '标题')),
  TextField(focusNode: second,
      decoration: const InputDecoration(labelText: '作者')),
]);`),'提交标题时将焦点给作者。','第一框按下一项后，作者输入框获得焦点。','用 Tab、Shift+Tab 与软键盘各测试一次，检查遮挡问题。',
'哪个 API 主动请求焦点？','requestFocus','dispose','clear','它把焦点请求交给焦点管理系统。'),
f('手势竞争与点击反馈',18,
'一次触摸可能同时符合点击、拖动或长按的初始条件。手势识别器会竞争，识别出滚动后不应再触发普通点击。InkWell 在 Material 上提供水波反馈。',
'把不同意图分给 onTap 和 onLongPress。使用显式文字说明，也给关键操作保留可发现的按钮入口。',
'onTapDown 可能在竞争结果确定前触发。不要把不可逆动作绑定在按下瞬间。',
state(`String action = '点击或长按';`,`return Material(
  color: Colors.indigo.shade50,
  child: InkWell(
    onTap: () => setState(() => action = '打开'),
    onLongPress: () => setState(() => action = '«打开⇒预览»'),
    child: Padding(padding: const EdgeInsets.all(32), child: Text(action)),
  ),
);`),'区分点击与长按。','短按显示打开，长按显示预览。','把卡片放进可滚动列表，手指拖动时检查是否误开。',
'为何不在 onTapDown 里确认购买？','按下还可能发展为拖动','它无法触发','它只支持鼠标','初始接触还未判定最终意图。'),
f('读屏语义与可访问操作',19,
'屏幕阅读器关注语义树。图标外观不能直接传达动作，IconButton 的 tooltip 可提供文字说明。状态改变后描述也应更新。',
'用 Semantics 补充选中状态，按钮始终保持足够的触控范围。用读屏验证操作名称、当前状态和焦点顺序。',
'只依靠颜色表达状态对部分用户并不清楚。图标形状、文字与语义应保持一致。',
state('bool saved = false;',`return Semantics(
  selected: saved,
  child: IconButton(
    tooltip: saved ? '«收藏⇒取消收藏»' : '收藏',
    icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border),
    onPressed: () => setState(() => saved = !saved),
  ),
);`),'已收藏时描述下一步可执行的动作。','按钮在空心与实心间切换，提示同步变为“取消收藏”。','在大字号与读屏模式下测试。使用 find.byTooltip 校验两种状态。',
'读屏用户主要依靠什么理解图标动作？','语义描述','图标颜色','图片像素数','文本标签和角色能被辅助技术读取。'),
]),
chapter(6, '导航与页面通信', '路由栈、弹窗、返回保护和深链', [
f('入栈与带类型返回',19,
'Navigator.push 把新路由压入栈并返回 Future。详情页通过 pop 携带结果，调用方 await 获得选择值。系统返回通常得到 null。',
'给 MaterialPageRoute 和 pop 声明相同结果类型。异步回来后检查 mounted，再决定是否修改原页面。',
'不要把用户取消当作选择一个空值。保留原值可以避免误清除。',
state("String book = '选书';",`return FilledButton(onPressed: () async {
  final picked = await Navigator.push<String>(context,
      MaterialPageRoute<String>(builder: (ctx) => Scaffold(
        appBar: AppBar(title: const Text('选择')),
        body: ListTile(title: const Text('海风'),
            onTap: () => Navigator.pop(ctx, «null⇒'海风'»)),
      )));
  if (mounted && picked != null) setState(() => book = picked);
}, child: Text(book));`),'从详情页带回选中的书名。','选中海风后原按钮更新，直接返回则保持原值。','改为传回完整记录，区分用户取消和删除两类动作。',
'push 返回的 Future 通常何时完成？','所推路由被弹出时','创建 Widget 前','第一次 build 后','结果沿该路由的完成通道传回。'),
f('对话框的三种结果',18,
'showDialog 会创建自己的路由和构建上下文。确认可返回 true，取消返回 false，点遮罩或返回还可能得到 null。',
'把确认动作与实际状态修改分开。只有 true 允许修改。关闭对话框时使用对话框内部 ctx，避免多层导航中弹错页面。',
'用 result != false 会让 null 也通过，可能误删数据。',
state("bool exists = true;",`if (!exists) return const Text('已移除');
return OutlinedButton(onPressed: () async {
  final ok = await showDialog<bool>(context: context,
    builder: (ctx) => AlertDialog(title: const Text('移除书籍？'), actions: [
      TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('取消')),
      TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('确定')),
    ]));
  if (mounted && ok «!= false⇒== true») setState(() => exists = false);
}, child: const Text('移除'));`),'只接受明确确认。','取消和点遮罩都保留书籍，点确定才显示已移除。','用 Widget 测试覆盖三条关闭路径。',
'点击遮罩可能返回什么？','null','一定为 true','永不结束','没有显式结果时路由可以返回 null。'),
f('底部选择器与安全区',17,
'模态底部面板适合短操作列表。showModalBottomSheet 返回可空 Future，与弹窗一样，选择结果通过 pop 回传。',
'SafeArea 避免底部操作被系统手势区遮住。Column 使用最小主轴尺寸以贴合内容。长列表还应提供可滚动区域。',
'面板包含文本框时还需考虑 viewInsets.bottom 代表的键盘遮挡，单靠安全区不够。',
state("String filter = '全部';",`return ActionChip(label: Text(filter), onPressed: () async {
  final choice = await showModalBottomSheet<String>(
    context: context, builder: (ctx) => SafeArea(child: Column(
      mainAxisSize: MainAxisSize.«max⇒min»,
      children: [for (final value in ['全部', '未读'])
        ListTile(title: Text(value), onTap: () => Navigator.pop(ctx, value))],
    )));
  if (mounted && choice != null) setState(() => filter = choice);
});`),'让面板只占选项所需的高度。','触摸标签打开紧凑面板，选择未读后标签更新。','加入大量条目，改用有界 ListView，检查横屏可用性。',
'MainAxisSize.min 影响哪一轴？','Column 的高度','Column 的宽度','文字方向','Column 的主轴沿垂直方向。'),
f('PopScope 与未保存状态',19,
'支持预测性返回时，系统需要提前知道当前页面是否可退出。PopScope.canPop 反映当前状态。保存成功后再解除限制。',
'示例用按钮模拟草稿开关。onPopInvokedWithResult 接收是否已弹出的事实，可在未成功时解释原因。不要在已弹出时重复 pop。',
'不同平台对返回手势的处理不同。不能只依赖手势回调，页面内也要提供明确操作。',
state('bool dirty = true;',`return PopScope(
  canPop: «dirty⇒!dirty»,
  onPopInvokedWithResult: (didPop, result) {
    if (!didPop && dirty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('请先保存')));
    }
  },
  child: SwitchListTile(title: const Text('有未保存修改'),
    value: dirty, onChanged: (v) => setState(() => dirty = v)),
);`),'草稿未保存时阻止返回。','在 Android 上开启开关会阻止系统返回，关闭后允许正常返回。','嵌入第二页再测试返回，加入显式“保存并返回”操作。',
'需要在什么时候提供 canPop？','系统发起返回之前','只在页面释放时','pop 成功后','预测性返回需要预先获知限制。'),
f('从深链还原页面状态',20,
'声明式导航先从 URI 得到受控的页面状态，再映射成页面。这里只验证解析部分，用固定地址模拟外部链接。完整项目还需配置平台关联与 Router 或 go_router。',
'先校验段数和资源名称，再解析正整数编号。无效路径进入可恢复的提示页，不直接拼接到文件路径。',
'收到合法路径也需要检查资源是否存在和当前用户是否有权访问。链接本身不能授予访问权限。',
s(`Text(destination(Uri.parse('/books/42')))`,`String destination(Uri uri) {
  return switch (uri.pathSegments) {
    ['«book⇒books»', final raw] when (int.tryParse(raw) ?? 0) > 0 => '书籍 $raw',
    _ => '没有这个页面',
  };
}`),'让路径匹配复数资源名。','显示书籍 42，路径 /books/0 显示不存在提示。','为根路径、错误段数、非数字和合法详情各写一个测试，再设计浏览器后退行为。',
'此例验证了哪一步？','地址到业务状态的映射','平台域名关联','用户身份认证','平台分发与应用内解析是不同环节。'),
]),
]

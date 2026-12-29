import { chapter, flutter as f, screen, stateful as state } from './lab.ts'
import { reading, inventory, sample } from './books.ts'

const domain = `import 'dart:convert';

${reading}

${inventory}

const demoData = '${sample}';`
const main = `import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'shelf.dart';

void main() => runApp(const Lab());

abstract interface class Storage {
  Future<String?> read();
  Future<void> save(String text);
}

class LocalStore implements Storage {
  final prefs = SharedPreferencesAsync();
  static const key = 'moma.reading.v1';
  @override
  Future<String?> read() => prefs.getString(key);
  @override
  Future<void> save(String text) => prefs.setString(key, text);
}

class Lab extends StatelessWidget {
  final Storage? store;
  const Lab({super.key, this.store});
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: ThemeData(colorSchemeSeed: const Color(0xff087e83)),
    home: Shelf(store: store),
  );
}

class Shelf extends StatefulWidget {
  final Storage? store;
  const Shelf({super.key, this.store});
  @override
  State<Shelf> createState() => _ShelfState();
}

class _ShelfState extends State<Shelf> {
  late final Storage storage = widget.store ?? LocalStore();
  List<Reading>? books;
  bool busy = false, unread = false;
  String? loadError;
  final title = TextEditingController();
  final total = TextEditingController();

  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    title.dispose();
    total.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final data = await storage.read();
      final next = decodeShelf(data ?? demoData);
      if (mounted) setState(() => books = next);
    } catch (_) {
      if (mounted) setState(() => loadError = '读取失败，未覆盖存档');
    }
  }

  void message(String text) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  Future<bool> commit(List<Reading> next) async {
    if (busy || books == null) return false;
    setState(() => busy = true);
    try {
      await storage.save(encodeShelf(next));
      if (!mounted) return false;
      setState(() => books = next);
      return true;
    } catch (_) {
      if (mounted) message('保存失败，请重试');
      return false;
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> add() async {
    try {
      final b = Reading(title.text, 0, int.tryParse(total.text) ?? 0);
      if (books!.any((v) => v.title == b.title)) {
        message('书名重复');
        return;
      }
      if (await commit([...books!, b]) && mounted) {
        title.clear();
        total.clear();
      }
    } on FormatException catch (e) {
      message(e.message);
    }
  }

  Future<void> exchange() async {
    var draft = encodeShelf(books!);
    final text = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('复制备份或粘贴书单'),
        content: SizedBox(width: 480, child: TextFormField(
          initialValue: draft, onChanged: (value) => draft = value,
          minLines: 2, maxLines: 6,
          decoration: const InputDecoration(labelText: 'JSON'),
        )),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('关闭')),
          FilledButton(onPressed: () => Navigator.pop(ctx, draft),
              child: const Text('替换书单')),
        ],
      ),
    );
    if (!mounted || text == null) return;
    try {
      await commit(decodeShelf(text));
    } on FormatException {
      message('书单无效，已保留原数据');
    }
  }

  @override
  Widget build(BuildContext context) {
    final data = books;
    if (data == null) {
      return Scaffold(body: Center(child: loadError == null
          ? const CircularProgressIndicator()
          : TextButton(onPressed: () {
              setState(() => loadError = null);
              load();
            }, child: Text('$loadError · 重试'))));
    }
    final pages = data.fold<int>(0, (sum, b) => sum + b.page);
    final limit = data.fold<int>(0, (sum, b) => sum + b.total);
    final shown = data.where((b) => !unread || !b.done).toList();
    return Scaffold(
      appBar: AppBar(title: const Text('小墨书房'), actions: [
        IconButton(tooltip: '导入导出', onPressed: busy ? null : exchange,
            icon: const Icon(Icons.import_export)),
      ]),
      body: SafeArea(child: Center(child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 680),
        child: ListView(padding: const EdgeInsets.all(16), children: [
          Text('已读 $pages/$limit 页', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 12),
          LinearProgressIndicator(value: limit == 0 ? 0 : pages / limit),
          const SizedBox(height: 20),
          TextField(controller: title, enabled: !busy,
              decoration: const InputDecoration(labelText: '书名')),
          TextField(controller: total, enabled: !busy, keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: '总页数')),
          const SizedBox(height: 12),
          FilledButton(onPressed: busy ? null : add, child: Text(busy ? '保存中' : '加入书架')),
          SwitchListTile(title: const Text('只看未读完'), value: unread,
              onChanged: (v) => setState(() => unread = v)),
          if (shown.isEmpty) const Center(child: Text('没有符合条件的书')),
          for (final b in shown)
            Card(key: ValueKey(b.title), child: ListTile(
              title: Text(b.title),
              subtitle: Text('\${b.page} / \${b.total} 页'),
              trailing: IconButton(
                tooltip: b.done ? '已读完' : '下一页',
                icon: Icon(b.done ? Icons.check_circle : Icons.add),
                onPressed: busy || b.done ? null : () => commit([
                  for (final item in data) item.title == b.title ? item.advance() : item,
                ]),
              ),
            )),
        ]),
      ))),
    );
  }
}`

const tests = `import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import '../lib/main.dart';
import '../lib/shelf.dart';

class Memory implements Storage {
  String? value;
  bool fail = false;
  @override
  Future<String?> read() async => value;
  @override
  Future<void> save(String text) async {
    if (fail) throw StateError('offline');
    value = text;
  }
}

void main() {
  test('拒绝无效页码与重复标题', () {
    expect(() => Reading('海', 2, 1), throwsFormatException);
    final b = Reading('海', 1, 1);
    expect(b.advance().page, 1);
    expect(() => decodeShelf(encodeShelf([b, b])), throwsFormatException);
  });

  testWidgets('加书、翻页、筛选、重新载入', (t) async {
    final store = Memory();
    await t.pumpWidget(Lab(store: store));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField).first, '岛');
    await t.enterText(find.byType(TextField).last, '20');
    await t.tap(find.text('加入书架'));
    await t.pumpAndSettle();
    expect(decodeShelf(store.value!).last.title, '岛');
    await t.tap(find.byTooltip('下一页').first);
    await t.pumpAndSettle();
    await t.tap(find.text('只看未读完'));
    await t.pumpAndSettle();
    expect(find.text('星河'), findsNothing);
    await t.pumpWidget(const SizedBox());
    await t.pumpWidget(Lab(store: store));
    await t.pumpAndSettle();
    expect(find.text('已读 6/27 页'), findsOneWidget);
  });

  testWidgets('写入失败保留旧进度', (t) async {
    final store = Memory()..fail = true;
    await t.pumpWidget(Lab(store: store));
    await t.pumpAndSettle();
    await t.tap(find.byTooltip('下一页'));
    await t.pumpAndSettle();
    expect(find.text('已读 5/7 页'), findsOneWidget);
    expect(find.text('保存失败，请重试'), findsOneWidget);
  });

  testWidgets('损坏存档保留原文', (t) async {
    final store = Memory()..value = '{';
    await t.pumpWidget(Lab(store: store));
    await t.pumpAndSettle();
    expect(find.textContaining('未覆盖存档'), findsOneWidget);
    expect(store.value, '{');
  });
}`
const file = (src: string) => ({ 'lib/main.dart': src, 'lib/shelf.dart': domain })
const useShelf = "import 'shelf.dart';"
export const flutterProject = chapter(12, '实战 · 小墨书房', '书单互通、进度更新与故障恢复', [
f('复用 Dart 的阅读协议',20,
'打开 lib/shelf.dart，找到 Dart 结课项目里的 Reading 和版本 1 协议。界面仅调用 decodeShelf，不重复解释 JSON 键名。先用内置书单建立静态页面。',
'在更大的应用中，解析应在加载阶段执行并缓存。这里数据很短，先用静态样本观察 Widget 与领域模型如何对接。',
'如果终端与界面使用两套进度规则，读完最后一页的判断可能相互矛盾。',
file(screen(`ListView(children: [
  for (final b in decodeShelf(demoData))
    ListTile(title: Text(b.title), subtitle: Text('\${b.«total⇒page»} / \${b.total}')),
])`,'',useShelf)),
'分子显示已读页数。','海风显示 2 / 4，星河显示 3 / 3。','把 Dart 示例的 books.json 内容替换到 demoData，核对标题和页码。',
'页码约束由谁统一执行？','Reading 工厂','AppBar','滚动控制器','CLI 与界面共用领域规则。'),
f('不可变更新与完成边界',21,
'点击一本书时，构造新列表，只替换选中的对象。Reading.advance 负责页码上限，界面通过禁用按钮说明已读完。',
'列表重建后，把原来对象与新对象放在一起比较，验证历史快照不变。为每一行提供稳定书名作为键，沿用协议的唯一性约束。',
'如果先筛选再用显示位置修改原数组，可能改错书。要用稳定标识定位。',
file(state('List<Reading> books = decodeShelf(demoData);',`return ListView(children: [
  for (final b in books)
    ListTile(key: ValueKey(b.title), title: Text(b.title),
      subtitle: Text('\${b.page} 页'),
      trailing: IconButton(icon: const Icon(Icons.add),
        onPressed: b.done ? null : () => setState(() {
          books = [for (final item in books)
            item.title «!=⇒==» b.title ? item.advance() : item];
        }))),
]);`,useShelf)),
'只更新被点击的书。','海风可推进到第 4 页，星河保持第 3 页。','把显示顺序反转，确认修改目标仍然正确。',
'为什么使用标题定位？','本协议已保证规范标题唯一','标题永远不会改变','只能按字符串比较','这里明确了标题作为标识的前提。'),
f('筛选与总进度分离',21,
'顶部统计属于整份书单，底部筛选仅改变可见项目。分别计算汇总与过滤，避免隐藏已完成的书后总进度突然变小。',
'总进度用页数加权，保留 double 给进度条。显示整数百分比时再取整。空书架不做除法。',
'空筛选结果与从未添加书籍是两种状态，可以给出不同的恢复操作。',
file(state(`final books = decodeShelf(demoData);
bool only = false;`,`final shown = books.where((b) => !only || !b.done);
final done = «shown⇒books».fold<int>(0, (a, b) => a + b.page);
final total = «shown⇒books».fold<int>(0, (a, b) => a + b.total);
return ListView(children: [
  Text('已读 $done/$total 页'),
  LinearProgressIndicator(value: total == 0 ? 0 : done / total),
  SwitchListTile(title: const Text('只看未读完'), value: only,
      onChanged: (v) => setState(() => only = v)),
  for (final b in shown) ListTile(title: Text(b.title)),
]);`,useShelf)),
'同时修正分子和分母的数据来源。','开启筛选后只显示海风，顶部仍为 5/7 页。','加一个只统计筛选结果的独立标签，明确标注它的范围。',
'切换筛选后总进度为什么应不变？','阅读记录没有变化','开关没有触发重建','进度条会缓存所有值','展示条件不能改变领域数据。'),
f('完整书房与本地恢复',25,
'把表单、书单与本地存储接起来。首次打开没有存档，加载演示数据。通过右上角的导入导出按钮复制备份，也可粘贴 Dart 的 JSON 替换整份书单。替换前先自行备份。',
'追踪 load、commit 和 exchange。存储返回 null 才代表首次使用。坏数据应停在错误页，不能自动用示例覆盖。写入期间用 busy 限制重复提交，写入成功再更新界面。',
'偏好存储适合本例的小型非关键书单。没有多进程事务保证。重要或大量数据应使用数据库、备份与迁移策略。',
file(main.replace('data ?? demoData','«demoData⇒data ?? demoData»')),
'优先恢复已有存档。','添加一本书后重新启动，新增书和进度仍在。非法 JSON 不会替换原书单。','从 Dart 导入，翻页后复制 JSON，再交给 CLI 校验。试用重复书名和超出页数的书单。',
'损坏的存档应该怎样处理？','报告错误并保留原文','无条件写入默认数据','跳过所有校验','缺失与损坏应分别处理。'),
f('用失败测试验收交付',26,
'本节附带完整应用和四项测试。Storage 将真实偏好存储与内存替身隔开。执行 flutter test 可以稳定模拟写入失败、损坏存档与重新挂载，无需改动设备数据。',
'先构造下一份列表，再等待 save，确认组件仍然挂载后才更新 books。练习版本提前显示了未保存的数据。让失败测试先复现错误，再恢复正确的提交顺序。',
'内存测试只证明调用契约。在真实设备还要验证首次启动、重启恢复、导入失败、升级、键盘遮挡和大字号。不要用测试替身代替插件验收。',
{...file(main.replace('await storage.save(encodeShelf(next));','«setState(() => books = next);⇒await storage.save(encodeShelf(next));»').replace('      setState(() => books = next);\n      return true;', '      «await storage.save(encodeShelf(next));⇒setState(() => books = next);»\n      return true;')), 'test/widget_test.dart': tests},
'调整两行，让界面仅在保存成功后提交新列表。','四项测试通过。模拟写入失败时显示提示，原有 5/7 页保持不变。','新增第五项测试，导入重复书名时检查旧列表和已保存内容均未改变。再在真机执行一次重启恢复。',
'哪个故障最能暴露提前修改界面的错误？','存储写入失败','更换文字颜色','旋转图标','失败后仍显示新页码说明界面偏离了已确认数据。'),
])

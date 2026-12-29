import { chapter, dart as d } from './lab.ts'

export const reading = `class Reading {
  final String title;
  final int page;
  final int total;
  const Reading._(this.title, this.page, this.total);

  factory Reading(String title, int page, int total) {
    final name = title.trim();
    if (name.isEmpty || total <= 0 || page < 0 || page > total) {
      throw const FormatException('书名或页数无效');
    }
    return Reading._(name, page, total);
  }

  factory Reading.parse(Object? row) => switch (row) {
    {'title': String t, 'page': int p, 'total': int n} => Reading(t, p, n),
    _ => throw const FormatException('记录格式无效'),
  };

  bool get done => page == total;
  Reading advance() => done ? this : Reading(title, page + 1, total);

  Map<String, Object> toJson() =>
      {'title': title, 'page': page, 'total': total};
}`
export const inventory = `List<Reading> decodeShelf(String text) {
  final Object? data = jsonDecode(text);
  if (data case {'version': 1, 'books': List<Object?> rows}) {
    final books = rows.map(Reading.parse).toList();
    if (books.map((b) => b.title).toSet().length != books.length) {
      throw const FormatException('书名重复');
    }
    return books;
  }
  throw const FormatException('不支持的版本或结构');
}

String encodeShelf(List<Reading> books) =>
    jsonEncode({'version': 1, 'books': books});`
export const sample = '{"version":1,"books":[{"title":"海风","page":2,"total":4},{"title":"星河","page":3,"total":3}]}'
const shelf = `import 'dart:convert';

${reading}

${inventory}`
const cli = `import 'dart:io';
import '../lib/shelf.dart';

void main(List<String> args) async {
  try {
    final text = args.isEmpty
        ? '${sample}'
        : await File(args.first).readAsString();
    final books = decodeShelf(text);
    if (args.contains('--json')) {
      print(encodeShelf(books));
      return;
    }
    final pages = books.fold<int>(0, (a, b) => a + b.page);
    final total = books.fold<int>(0, (a, b) => a + b.total);
    final percent = total == 0 ? 0 : pages * 100 ~/ total;
    print('已读 $pages/$total 页，$percent%');
    for (final b in books.where((b) => !b.done)) {
      print('继续阅读：\${b.title}，下一页 \${b.page + 1}');
    }
  } on FormatException catch (e) {
    stderr.writeln(e.message);
    exitCode = 65;
  } on FileSystemException {
    stderr.writeln('无法读取书单文件');
    exitCode = 66;
  }
}`
function files(main: string, lib = shelf) {
  return {
    'bin/main.dart': main.includes('void main(') ? main : `import '../lib/shelf.dart';

void main() {
  ${main}
}`,
    'lib/shelf.dart': lib,
    'books.json': sample,
  }
}
export const dartProject = chapter(12, '实战 · 阅读进度工具', '导入书单、聚合页数与 JSON 交换', [
d('建立合法的阅读记录',21,
'要把同一份书单带进 Flutter，先确定记录约束。标题去空白后必须有内容，总页数为正，已读页数允许零和最后一页。把构造入口集中在 Reading 工厂。',
'字段设为 final。advance 用新对象表示进度变化，让界面能保留修改前的快照。阅读完毕再次操作时直接返回自身。',
'用大于等于拦截上界，会使合法的最后一页永远无法保存。',
files(`print(Reading(' 海风 ', 4, 4).done);`,reading.replace('page > total','page «>=⇒>» total')),
'允许最后一页，继续拒绝超读。','true','分别构造空标题、零总页数、负数、恰好读完、超出一页五组输入。',
'为什么 page 可以为零？','书籍可能尚未开始','零表示无效总页数','索引一定从一开始','这里记录已经读完的页数。'),
d('从版本化 JSON 导入',22,
'文件的根对象包含 version 和 books 数组。先确认根结构，再逐行调用 Reading.parse，把格式与业务约束分开验证。对照工程中的 books.json。',
'在临时列表中完成全部解析，再一次性交付给调用者。遇到中途的坏记录时，不会泄漏一半成功的结果。',
'新版本文件不能直接按旧结构覆盖保存。先拒绝不支持的版本，再决定是否需要显式迁移。',
files(`print(decodeShelf('${sample}').length);`,shelf.replace("'version': 1, 'books': List", "'version': «2⇒1», 'books': List")),
'按当前协议读取版本 1。','2','修改第二条记录的 page 类型，确认解析失败时拿不到半份列表。',
'版本检查为什么在映射前？','先确定数据遵循什么结构','降低字体大小','避免创建 Future','同一字段在不同协议中可能含义不同。'),
d('重复标题与规范化',21,
'这个小项目约定同名书只记录一次。用清洗后的标题去重，然后比较集合大小与原列表长度。命中重复时报告错误，保留原文件。',
'如果业务允许同名不同版，就要引入独立 ID，并由导入、Widget 的 Key 和存档共同使用。不能只改界面显示。',
'如果先按标题转 Map，后面的记录可能覆盖前面的记录，导致重复信息无法找回。',
files(`try {
    decodeShelf('${sample.replace('星河',' 海风 ')}');
    print('已接收');
  } on FormatException catch (e) {
    print(e.message);
  }`,shelf.replace('!= books.length', '«>⇒!=» books.length')),
'拒绝 trim 后重名的书籍。','书名重复','自行加入稳定 ID，保留两条同名书并验证导出再导入。',
'在本项目中何时判重？','标题清洗之后','读取文件之前','只在展示时','按业务使用的规范值判重。'),
d('按页数加权统计',22,
'一本 4 页读了 2 页，另一本 3 页全部读完。把已读页数相加，再除以总页数，得到 5/7。直接平均两本书的百分比会给短书过大权重。',
'总页数为零时，界面约定显示零。整数百分比在最后截断，避免每本书先取整造成误差。',
'先做整数除法再乘 100 会让任何非满进度都变为零。',
files(`final books = decodeShelf('${sample}');
  final pages = books.fold<int>(0, (a, b) => a + b.page);
  final total = books.fold<int>(0, (a, b) => a + b.total);
  print(total == 0 ? 0 : «pages ~/ total * 100⇒pages * 100 ~/ total»);`),
'先放大分子再取整。','71','把第二本改为 300 页，比较平均百分比和加权进度。',
'5 页除以 7 页的截断百分比是多少？','71','75','0','先计算 500 再整除 7。'),
d('交付可交换书单的 CLI',25,
'从 bin/main.dart 跟踪输入、校验、汇总与输出。无参数运行内置书单。传入 books.json 时读取文件，再加 --json 时输出标准 JSON，可在 Flutter 第 12 章导入。',
'执行 dart run bin/main.dart books.json --json，再将结果交回 decodeShelf，比较每条记录。格式错误与文件读取失败使用不同退出码，以便脚本区分。',
'已读页数代表读完了几页。下一页比它多一，已经完成的书不应再出现在继续阅读列表里。',
files(cli.replace('!b.done','«b.done⇒!b.done»').replace('b.page + 1','«b.page⇒b.page + 1»')),
'筛选未完成书目并修正下一页。','已读 5/7 页，71%\n继续阅读：海风，下一页 3','用空书单、重复标题、损坏文件、丢失路径与全读完书单做一次发行验收。保留一份 JSON 交给 Flutter。',
'为什么要保留机器可读的输出？','让另一应用复用同一数据契约','让所有记录变成字符串','避免检查版本','结构化数据不依赖展示语言。'),
])

import { chapter, dart as d, program as p } from './lab.ts'

export const model = [
chapter(4, '设计可靠的对象', '构造器、接口、混入和相等性', [
d('初始化列表与不可变字段',16,
'构造器的初始化列表在构造器体之前执行。final 字段要在进入构造器体前就准备好。用输入参数构建规范化标题，可以让每个读取者看到同一结果。',
'this.title 适合原样保存参数。需要加工输入时，使用普通参数加冒号初始化。初始化表达式不能依赖尚未完成的 this。',
'final 不保证传入集合的内部不可变。保存集合还应考虑防御性复制。',
p(`print(Book(' 海风 ').title.length);`,`class Book {
  final String title;
  Book(String raw) : title = «raw⇒raw.trim()»;
}`),'在创建对象时去掉首尾空白。','2','试着加入副标题字段，把缺失值统一设为空字符串。',
'初始化列表什么时候执行？','进入构造器体前','第一次访问字段后','对象销毁时','字段初始化先于构造器体。'),
d('工厂构造与输入约束',17,
'factory 可以先校验再选择实例，也可以返回已经存在的实例。用私有生成式构造器集中表示合法值，外部从工厂入口创建。',
'把边界放在创建处，调用者就不必在每次累计时重复判断。参数名、原值和异常类型有助于定位错误。',
'assert 在部分构建模式下会被关闭。来自用户的输入需要一直生效的检查。',
p(`try {
  print(Pages(0).value);
} on ArgumentError {
  print('无效页数');
}`,`class Pages {
  final int value;
  Pages._(this.value);
  factory Pages(int n) {
    if (n «<⇒<=» 0) throw ArgumentError.value(n, 'n');
    return Pages._(n);
  }
}`),'拒绝所有非正页数。','无效页数','测试 -1、1 和大整数。再写一个 tryCreate，比较返回 null 与抛错的调用体验。',
'factory 必须创建新对象吗？','可复用现有对象','必须创建','只能返回 null','它可以决定本次返回哪个符合类型的实例。'),
d('抽象接口与依赖反转',18,
'abstract interface class 描述一组可调用能力。业务函数只知道读取书名的方法。测试时可以替换内存实现，生产中接入文件或服务。',
'implements 要求实现实例接口，不继承其中的方法体。extends 则建立继承关系。interface 修饰符还限制其他库直接继承该类。',
'如果函数参数直接写成具体实现，第二个实现就难以传入。',
p(`print(heading(Shelf()));`,`abstract interface class Source {
  String read();
}
class Shelf implements Source {
  @override
  String read() => '潮汐';
}
String heading(«Shelf⇒Source» s) => '书名：' + s.read();`),'让标题函数依赖抽象接口。','书名：潮汐','实现第二个 Source，返回固定测试值，确认不需要改 heading。',
'implements 会继承具体实现吗？','不会','自动继承','只继承构造函数','它约束对外可见的实例成员签名。'),
d('mixin 复用行为',17,
'混入可以给不同类复用一组实例行为。用抽象 getter 表达行为所需的数据，让使用者提供来源。需要调用特定父类方法时还可以用 on 限定宿主。',
'多个 mixin 按 with 的顺序应用。后面的同名实现可以覆盖前面的实现，调用 super 时要考虑整条链。',
'混入定义可变字段时，每个实例各有一份，不能由此推断它是共享服务。',
p(`print(Note().tag);`,`mixin Tagged {
  String get title;
  String get tag => '«@⇒#»$title';
}
class Note with Tagged {
  @override
  final title = '阅读';
}`),'统一生成井号标签。','#阅读','给另一个类混入 Tagged，删掉 title 观察诊断。',
'这里谁提供 title？','具体宿主类','编译器生成的常量','print','抽象 getter 把需求交给实现者。'),
d('值相等与哈希集合',20,
'对象默认通常按身份比较。把书籍编号当值对象时，两个包装同一编号的实例应相等。Set 先借助 hashCode 定位候选，再用 == 比较。',
'相等必须推出哈希一致，反过来不成立。示例故意采用固定哈希来暴露碰撞。完成练习后可改成 id.hashCode 提升分布质量。',
'参与相等和哈希的字段如果在入集合后改变，按新值查询可能再也找不到原元素。',
p(`print({BookId(1), BookId(1), BookId(2)}.length);`,`final class BookId {
  final int id;
  BookId(this.id);
  @override
  bool operator ==(Object o) => o is BookId && «identical(this, o)⇒id == o.id»;
  @override
  int get hashCode => «0⇒id.hashCode»;
}`),'按编号判重，并改进哈希分布。','2','验证自反、对称、传递。再用 Map 查询同编号的另一实例。',
'不同编号能有相同哈希吗？','允许发生碰撞','绝不允许','碰撞时自动合并','最后还要比较 ==。'),
]),
chapter(5, '现代 Dart 类型系统', '泛型、扩展、记录与穷尽匹配', [
d('泛型约束与可空返回',17,
'泛型让输入元素与返回值共享同一个类型参数。T extends num 限制合法实参，同时允许在实现里使用数值比较。',
'空列表没有最大值。用 T? 表达这个分支，保留调用者传入的 int 或 double 精度信息。单次扫描只保存当前候选。',
'把最大值初始化为零会让全负数组得到不在输入中的答案。',
p(`print([maxOf([-8, -2, -5]), maxOf<int>([])]);`,`T? maxOf<T extends num>(List<T> xs) {
  T? best;
  for (final n in xs) {
    if (best == null || n «<⇒>» best) best = n;
  }
  return best;
}`),'保留更大的候选。','[-2, null]','传 double.nan 后比较排列顺序，设计拒绝非有限数的策略。',
'这里 extends num 约束什么？','类型参数的上界','集合长度','返回值非空','T 必须是 num 的子类型。'),
d('扩展方法的静态解析',17,
'extension 给已有类型增加调用语法，选择哪个扩展取决于接收者的静态类型。相同对象放进 Object 变量后，可用扩展也会改变。',
'扩展不能给原对象添加实例存储。适合把无副作用的格式化操作放在靠近使用处的库中。',
'dynamic 调用走动态分派，不会自动找到静态扩展方法。',
p(`print(65.asTime());`,`extension Minutes on int {
  String asTime() {
    final h = this ~/ 60;
    final m = (this % 60).toString().padLeft(«1⇒2», '0');
    return '$h:$m';
  }
}`),'分钟不足两位时补零。','1:05','给 Object 也定义同名扩展，比较 Object x = 65 与 int x = 65。',
'决定扩展方法解析的是？','静态类型和可见扩展','运行时地址','参数变量名','扩展在静态分析阶段确定。'),
d('记录与解构赋值',16,
'Record 把多个值作为一个不可变聚合返回。位置字段按位置匹配，命名字段的名字参与类型。适合局部返回多个关联值。',
'用模式直接取出 total 和 count。字段声明顺序变化不会改变命名字段的含义，字段的值对象仍可能可变。',
'两个业务概念结构相同就可能彼此赋值。需要身份和不变量时考虑专用类。',
p(`final (:total, :count) = stats([3, 6, 9]);
print('$count 项，共 $total 页');`,`({int count, int total}) stats(List<int> xs) =>
    (count: xs.length, total: xs.fold(0, (a, b) => a «-⇒+» b));`),'一次返回项数和总页数。','3 项，共 18 页','交换返回字段的书写顺序，再尝试重命名字段。',
'命名记录字段顺序决定类型吗？','不决定','决定','仅在空记录中决定','命名字段按名称与类型匹配。'),
d('集合模式与守卫',18,
'Map 模式可以同时判断键是否存在、值类型是否正确并绑定变量。when 在结构匹配后追加业务限制。',
'匹配成功分支获得具体的 String 和 int。失败统一转向兜底。Map 模式允许存在额外键，若协议要求严格字段集合还要检查长度。',
'把外部数据直接 as 成目标类型会让坏行在运行时抛出异常。',
p(`print([read({'pages': 8}), read({'pages': -1}), read({})]);`,`int? read(Object? data) => switch (data) {
  {'pages': int n} when «n != 0⇒n > 0» => n,
  _ => null,
};`),'只接收正整数页数。','[8, null, null]','用字符串数字、空值和含额外字段的对象试验。',
'when 在哪里生效？','对应模式匹配成功后','解码 JSON 之前','函数返回之后','只有成功绑定模式变量后才判断守卫。'),
d('密封类与状态穷尽',19,
'sealed 把直接子类型限定在同一个库，编译器因此能检查 switch 是否覆盖全部情况。加载、成功、失败可以各自携带合法字段。',
'对象模式同时判断类型并读取 getter。新增一种状态时，穷尽检查能指出还需要补充哪些界面分支。',
'随手添加通配符会把将来的新状态悄悄归到旧逻辑。',
p(`print(label(Ready(7)));`,`sealed class Result {}
class Loading extends Result {}
class Ready extends Result {
  final int n;
  Ready(this.n);
}
class Failed extends Result {}
String label(Result r) => switch (r) {
  Loading() => '读取中',
  Ready(:final n) => '$n 本',
  «_⇒Failed()» => '读取失败',
};`),'用明确的失败类型代替兜底。','7 本','加入 Empty 状态，比较修改前后分析器能否找到遗漏。',
'为何能判断穷尽？','直接子类型集合受库边界约束','所有类都是 final','运行时遍历了所有对象','静态分析器可列出封闭层次的直接分支。'),
]),
chapter(6, '数据边界与异常', '解析、序列化、日期、资源释放', [
d('tryParse 与输入分层',15,
'外部文本先去空白，再转换，最后检查范围。int.tryParse 在格式错误时返回 null，适合处理用户可修正的输入。',
'让失败保持为 null，调用层才能区分有效的零和值缺失。字符串转为数字后再做范围检查，避免按字典序比较。',
'默认整数解析可能接受十六进制前缀。十进制表单可显式指定 radix。',
p(`print([' 12 ', '0', '0x10', 'x'].map(parse).toList());`,`int? parse(String text) {
  final n = int.tryParse(text.trim(), radix: 10);
  return n != null && n «>=⇒>» 0 ? n : null;
}`),'仅接受十进制正数。','[12, null, null, null]','加入上限 9999，分别测试 9999 和 10000。',
'输入 abc 会发生什么？','转换得到 null','自动得到 0','返回 NaN','tryParse 通过可空返回值报告格式问题。'),
d('JSON 的双向转换',18,
'jsonDecode 的返回值是动态数据。先收窄到 Object?，用模式检查结构，再交给业务代码。反向调用 jsonEncode 需要可编码的基本值或提供 toJson。',
'区分语法合法与结构合法。缺少键的对象仍可能是合法 JSON。持久化时加入版本号，便于以后升级。',
'JSON 对象的键应为字符串，DateTime 等对象需要先约定表示方式。',
p(`final Object? raw = jsonDecode('{"pages":8}');
if (raw case {'pages': int n}) {
  print(jsonEncode({'pages': n «-⇒+» 1}));
}`,'',`import 'dart:convert';`),'解析页码并序列化下一页。','{"pages":9}','分别试缺失键和不完整 JSON，记录进入哪个失败分支。',
'jsonDecode 成功能保证字段类型正确吗？','还需检查结构','一定正确','只接受整数','解码只理解 JSON 语法及基本值。'),
d('UTF-8 编解码与字节长度',16,
'网络和文件通常传输字节，界面持有字符串。utf8.encode 把文本转换为字节序列。UTF-8 对不同码点使用不同数量的字节。',
'中文“书”在 UTF-8 中占三个字节，字母 A 占一个。使用 utf8.decode 做往返验证，捕获错误编码造成的乱码。',
'分块流可能恰好从多字节字符中间切开。用流转换器连续解码，避免逐块独立 decode。',
p(`const s = '书A';
final bytes = utf8.encode(s);
print(«s.length⇒bytes.length»);
print(utf8.decode(bytes));`,'',`import 'dart:convert';`),'输出实际字节数和还原文本。','4\n书A','将输入改为表情，比较 UTF-8 字节数与码点数。',
'传输大小应按什么统计？','所用编码的字节数','字符串的 length','字体大小','同一文本在不同编码下长度可能不同。'),
d('时间点、时区与区间',17,
'带 Z 的 ISO 文本指向 UTC 时间点。带明确偏移量的文本可表示同一瞬间。difference 计算经过的时长，inMinutes 截去不足一分钟的部分。',
'存档统一用 UTC，显示时再转为本地时间。判断时间点相同可以使用 isAtSameMomentAs，特别是本地和 UTC 混合时。',
'跨夏令时切换的日历日未必恰好 24 小时。按日期分组要先确定业务时区。',
p(`final begin = DateTime.parse('2026-01-01T23:50:00Z');
final end = DateTime.parse('2026-01-02T08:10:00+08:00');
print(«begin.difference(end)⇒end.difference(begin)».inMinutes);`),'正确计算跨日阅读时间。','20','把结束时刻改为 UTC 表示，验证差值不变。',
'difference 返回何种值？','Duration','DateTime','格式化文本','两个时间点相减得到带方向的时长。'),
d('捕获、清理与 rethrow',17,
'on 指定处理的异常类型，catch 可绑定异常对象与栈。finally 在正常返回或异常退出时都执行，适合关闭当前作用域拥有的资源。',
'只处理能够解释的异常。需要交给上层时用 rethrow 维持原始堆栈，便于定位最初出错的位置。',
'finally 内 return 会遮蔽原返回值或异常，清理时不要改变业务结果。',
p(`try {
  print(int.parse('bad'));
} on «StateError⇒FormatException» {
  print('格式错误');
} finally {
  print('清理');
}`),'只捕获数字解析错误。','格式错误\n清理','传入合法整数，再把解析抽成函数并记录 catch(e, stack) 的第一帧。',
'没有发生异常时 finally 会执行吗？','会','不会','仅在调试时','离开 try 语句时仍要执行清理。'),
]),
]

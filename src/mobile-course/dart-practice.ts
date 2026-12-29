import { chapter, dart as d, program as p, asyncProgram as a } from './lab.ts'

export const practice = [
chapter(10, '网络与数据服务', 'URI、HTTP、缓存和失败重试', [
d('组合可编码的请求地址',15,
'路径片段与查询参数有不同的编码规则。使用 Uri.https 接收主机、未编码的路径和查询字典，能正确保留值中的空格、中文与 &。',
'先从业务值构造 URI，再通过 queryParameters 解析回来做往返校验。这个练习不发送网络请求。',
'提前手工编码再交给构造器可能发生二次编码，服务端收到的就不再是原文。',
p(`const text = 'Dart & 书';
final uri = Uri.https('example.org', '/search', {'«key⇒q»': text});
print(uri.queryParameters['q']);`),'按接口约定使用 q 作为查询键。','Dart & 书','用 +、斜杠和问号做往返实验，观察 uri.toString()。',
'查询值含 & 时该怎么办？','交给查询参数构造器编码','直接拼在 URL 后','删掉 &','结构化构造保留值和字段边界。'),
d('本机 HTTP 请求与响应',21,
'这个小服务器只绑定回环地址，端口 0 让系统选择空闲端口。getUrl 获得请求对象，close 发出请求并等待响应头，响应体再从流中读取。',
'先检查状态码，再按协议解码响应内容。示例只发送两个字符，真实大响应应控制读取量并为连接和读取分别设置期限。',
'用 finally 释放自己创建的客户端和服务器。长期服务一般复用客户端，由拥有者统一关闭。',
a(`final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
final client = HttpClient();
server.listen((request) async {
  request.response.write('ok');
  await request.response.close();
});
try {
  final url = Uri.http('127.0.0.1:\${server.port}', '/books');
  final request = await client.getUrl(url);
  final response = await request.close();
  final text = await response.transform(utf8.decoder).join();
  print(response.statusCode == «201⇒200» ? text : '失败');
} finally {
  client.close(force: true);
  await server.close(force: true);
}`,'',`import 'dart:convert';
import 'dart:io';`),'识别 GET 成功的 200 响应。','ok','把服务器改成 404，并在客户端区分资源不存在和网络断开。',
'为什么使用端口 0？','让系统分配端口','自动连接公网','不用释放连接','不同实验可以避免争用固定端口。'),
d('注入传输函数与状态映射',18,
'把传输依赖表示为返回 Future 的函数。业务层只认识状态码和正文，测试时直接注入固定响应即可覆盖难以稳定重现的故障。',
'先区分成功、找不到、未知失败。不存在与空内容的含义可能不同，调用端可以据此展示不同提示。',
'HTTP 成功码不能证明正文满足业务结构。实际协议还要解析并验证。',
a(`print(await lookup(() async => (404, '')));`,`Future<String> lookup(Future<(int, String)> Function() get) async {
  final (status, data) = await get();
  return switch (status) {
    200 => data,
    «400⇒404» => '没找到',
    _ => '服务异常',
  };
}`),'区分未找到与其他异常。','没找到','注入 200 空字符串和 503，写出三种结果的展示策略。',
'函数注入带来什么好处？','离线重现指定响应','自动修复网络','保证接口永不变化','业务测试可以控制传输边界。'),
d('有限重试与幂等',18,
'临时不可用时可以对幂等读取有限重试。参数 attempts 指总请求次数，包括第一次。真实服务还要设置等待间隔、随机抖动和总时间预算。',
'例子前两次返回 503，第三次成功。对明确的参数错误立即结束。这样能用请求计数验证边界，避免无限循环。',
'写入重试可能重复创建数据。只有明确幂等约束或有去重机制时才考虑自动重试。',
a(`var calls = 0;
Future<int> get() async => ++calls < 3 ? 503 : 200;
const attempts = 3;
for (var i = 1; i «<⇒<=» attempts; i++) {
  final status = await get();
  print(status);
  if (status != 503) break;
}`),'总计最多请求三次。','503\n503\n200','模拟一直 503、首次 400 和第二次成功，分别断言次数。',
'为何不能无限重试？','会放大故障并持续占用资源','Future 只能用一次','所有失败都必定永久存在','总预算限定失败成本。'),
d('缓存过期与可测试的时钟',18,
'用注入的当前时间判断新鲜度。有效区间定义为写入时刻到截止时刻的左闭右开区间，相等时已经过期。',
'测试中不用真的等待十分钟。把基准时刻固定，再分别加上九分钟和十分钟，能准确验证边界。',
'若设备时钟回拨，负年龄不应被当作正常缓存。进程内测量耗时优先考虑 Stopwatch。',
p(`final saved = DateTime.utc(2026);
bool fresh(DateTime now) {
  final age = now.difference(saved);
  return !age.isNegative && age «<=⇒<» const Duration(minutes: 10);
}
print([9, 10].map((m) => fresh(saved.add(Duration(minutes: m)))).toList());`),'让恰好十分钟的缓存失效。','[true, false]','把过期值作为离线后备，增加标识说明数据可能陈旧。',
'为何测试中传入 now？','稳定覆盖临界时刻','让时钟自动同步','减少数据条数','显式输入能重现特定时间。'),
]),
chapter(11, '包、测试与性能', '库边界、回归测试、复杂度与发布', [
d('pubspec 与库边界',17,
'pubspec.yaml 声明包名、SDK 范围与依赖。先执行 dart pub get 生成包配置，再按 package:包名/路径 导入 lib 下的文件。bin 存放命令入口。',
'下划线开头的声明在 Dart 中属于库私有。把解析和展示分开放，调用者只依赖公开函数。用工程文件面板查看另一个文件。',
'同一个包不等于同一个库。普通独立文件不能直接访问对方的私有函数。',
{'bin/main.dart':`import 'package:moma_lab/title.dart';

void main() {
  print(«_clean⇒display»('  山海 '));
}`,'lib/title.dart':`String _clean(String s) => s.trim();
String display(String s) => '《\${_clean(s)}》';`},
'通过公共函数获得带书名号的标题。','《山海》','重命名私有函数但保持公开签名不变，看看调用者是否需要修改。',
'package 导入默认从哪里查找库？','对应包的 lib 目录','bin 目录','当前终端目录','包配置将库 URI 映射到 lib。'),
d('表驱动回归测试',18,
'把输入和预期结果放进记录列表，逐行调用相同函数。失败消息包含触发输入和实际值，能快速定位临界点。',
'此处用显式抛错，直接运行也能发现失败。正式项目可执行 dart pub add dev:test，写入 test 目录并运行 dart test。',
'不要用被测函数本身生成预期值，否则同一个错误会出现在两边。',
p(`for (final (n, expected) in [(0, 0), (1, 1), (10, 1), (11, 2)]) {
  final got = pages(n);
  if (got != expected) throw StateError('$n 得到 $got');
}
print('4 项通过');`,`int pages(int n) => (n + «0⇒9») ~/ 10;`),'修复不足十项仍需一页的问题。','4 项通过','补充 20 和 21。把页大小改为参数，并检测非正大小。',
'哪组输入最容易暴露整页边界错误？','9、10、11','100、200、300','只有 0','相邻取值能区分向上和向下取整。'),
d('用不变量验证算法',19,
'具体例子容易漏掉组合。选一个始终成立的性质，例如拆分总分钟再合成时必须回到原值。对一段输入逐个验证，失败时保留最小反例。',
'还要验证余数范围，因为原值也可以被写成多组小时与分钟。性质测试和少量明确样例可以互相补充。',
'只检查有限区间无法证明所有输入都正确，尤其要留意负值和极大值。',
p(`for (var n = 0; n <= 1440; n++) {
  final (h, m) = (n ~/ 60, n % «59⇒60»);
  if (h * 60 + m != n || m < 0 || m >= 60) {
    throw StateError('反例 $n');
  }
}
print('通过');`),'恢复分钟拆分的两个不变量。','通过','先推断初始版本最小失败输入，再运行核对。',
'为什么还要检查 m < 60？','确保表示已规范化','避免浮点除法','减少循环次数','仅满足还原等式仍可能有 60 分钟这样的表示。'),
d('用索引替代重复扫描',18,
'对 m 个目标逐一在线性列表中查找，最坏要做约 m 乘 n 次比较。先构建哈希集合，平均查找成本可降到常数级，但要付出额外内存。',
'示例让查询复用同一个 Set。先验证结果一致，再比较包含建表成本和仅查找两种测量方式。',
'每次查询都重新 toSet 会抵消收益。少量查找或很短的列表未必值得建索引。',
p(`final books = List.generate(1000, (i) => i);
final index = books«⇒.toSet()»;
print([1, 3, 1001].where(index.contains).length);`),'只在查询前构建一次哈希索引。','2','用 Stopwatch 在不同规模下测量多轮，报告中位数与额外空间。',
'为什么结果没变也需要测量？','时间和空间成本可能不同','集合一定更快','输出顺序必然随机','正确性和效率需要分别验证。'),
d('命令行参数与发行构建',18,
'给工具设计稳定的参数契约。无参数运行内置样例，错误参数输出用法并返回非零退出码，调用脚本才能据此决定是否继续。',
'先运行 dart format . 和 dart analyze，再用 dart compile exe bin/main.dart -o reader.exe 构建 Windows 可执行文件。这个产物面向对应目标平台。',
'直接 exit 可能中断异步清理。可设置 exitCode 后正常返回，让待完成的清理继续。',
`import 'dart:io';

void main(List<String> args) {
  if (args.isNotEmpty) {
    stderr.writeln('用法：reader');
    exitCode = «0⇒64»;
    return;
  }
  print('ready');
}`,'参数错误时以约定的非零状态返回。','ready','多传一个参数，在 PowerShell 查看 $LASTEXITCODE，再比较标准输出与错误输出。',
'脚本通常如何判断运行失败？','查看非零退出码','依靠字体颜色','只查看文件大小','退出状态可以独立于人类可读消息处理。'),
]),
]

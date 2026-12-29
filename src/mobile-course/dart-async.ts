import { chapter, dart as d, program as p, asyncProgram as a } from './lab.ts'

export const asyncChapters = [
chapter(7, 'Future 与事件循环', '执行顺序、并发等待和过期响应', [
d('async 函数的暂停点',16,
'调用 async 函数会执行到第一个需要等待的 await。调用者立即得到 Future，后续工作在等待结果可用后继续。await 只挂起当前异步流程。',
'读例子时画两列，一列记录同步打印，一列记录挂起后的续体。保存 Future 而暂时不 await，调用者便能先做另一件事。',
'async 不会自动把 CPU 密集计算移到别的线程。',
a(`final job = read();
print('B');
await job;
print('D');`,`Future<void> read() async {
  print('A');
  «⇒await »Future<void>.delayed(Duration.zero);
  print('C');
}`),'让 C 在 B 后、D 前打印。','A\nB\nC\nD','改为直接 await read() 再打印 B，重新画时间线。',
'执行到 await 时谁暂停？','当前异步流程','整个进程','所有 isolate','其他就绪工作仍可继续。'),
d('微任务与事件队列',18,
'当前同步栈执行完后，事件循环优先处理已有微任务，再取下一条事件。Timer.run 安排一次后续事件，scheduleMicrotask 安排微任务。',
'即便定时器延迟为零，也要等有机会处理事件。微任务适合很短的收尾工作，递归追加会让其他事件长期等不到执行。',
'微任务也在当前 isolate 执行，不能提高大循环的并行度。',
p(`Timer.run(() => print('事件'));
«Timer.run⇒scheduleMicrotask»(() => print('微任务'));
print('同步');`,'',`import 'dart:async';`),'让后注册的微任务先于定时器。','同步\n微任务\n事件','在微任务里再安排一次微任务，验证下一个事件何时执行。',
'大量递归微任务最可能造成什么？','定时器和输入延迟','自动创建线程','缩短同步代码','微任务队列必须先得到处理。'),
d('Future.wait 的结果顺序',17,
'先创建两个 Future，再交给 Future.wait。等待期间两项工作可以交错推进。结果列表按输入顺序排列，完成顺序可以不同。',
'用 Completer 明确控制完成顺序，避免靠网络速度猜测。若只需要前一项的结果来启动后一项，则保持串行更清楚。',
'某项失败时，其他已启动任务不会因此被自动取消。',
a(`final one = Completer<int>(), two = Completer<int>();
final all = Future.wait([«two.future, one.future⇒one.future, two.future»]);
two.complete(2);
one.complete(1);
print(await all);`,'',`import 'dart:async';`),'让早完成的第二项仍排在第二位。','[1, 2]','试用 completeError，比较默认行为与 eagerError 为 true 的失败时机。',
'结果位置由什么决定？','传入 Future 的顺序','完成时间','数值大小','每个结果保留对应输入的位置。'),
d('超时与迟到的结果',18,
'timeout 返回一个新的 Future。在期限内没有结果时，可以抛出 TimeoutException 或用 onTimeout 给出替代值。原任务仍可能结束并产生副作用。',
'此处先等待超时分支，再手动完成源任务。两个结果不同，说明调用者改变了等待策略。真实请求还需要服务本身提供取消机制。',
'重试写操作前要考虑第一次写入已经成功的可能性。',
a(`final source = Completer<String>();
print(await source.future.timeout(Duration.zero,
    onTimeout: () => '«成功⇒超时»'));
source.complete('稍后完成');
print(await source.future);`,'',`import 'dart:async';`),'给超时分支返回明确状态。','超时\n稍后完成','去掉 onTimeout，捕获 TimeoutException，同时仍然完成源任务。',
'超时能保证后台任务停止吗？','不能','一定能','只要延迟为零就能','timeout 改变的是派生 Future。'),
d('用版本号处理请求竞态',19,
'连续搜索时，旧请求可能最后返回。每次启动时递增版本号，把当时的值捕获在局部变量。提交结果时再核对当前版本。',
'两个 Completer 人工制造逆序完成。只有当前版本能修改结果。相同检查还应覆盖失败提示和加载状态。',
'只比较搜索词无法区分 A、B、A 三次请求中前后两个 A。',
a(`var revision = 0;
var text = '';
Future<void> search(Future<String> response) async {
  final mine = ++revision;
  final data = await response;
  if («mine <= revision⇒mine == revision») text = data;
}
final old = Completer<String>();
final first = search(old.future);
await search(Future.value('新书'));
old.complete('旧书');
await first;
print(text);`,'',`import 'dart:async';`),'拒绝过期响应。','新书','让旧请求失败，验证新请求的成功提示不被覆盖。',
'版本号应在何时捕获？','每次启动请求时','返回结果后才生成','所有请求结束时','版本标识用户发出意图的顺序。'),
]),
chapter(8, 'Stream 与生成器', '事件流、订阅、背压与错误恢复', [
d('sync* 逐项生成',16,
'sync* 函数返回惰性 Iterable。每次 yield 交出一个值并保存当前位置，消费者继续请求时才恢复。take 能在满足数量后停止取值。',
'无穷序列只要配合有界消费就可以安全使用。先截断，再调用 toList，能把内存占用限制在可预测范围。',
'对无穷序列直接求 length 或 toList 会一直等待。',
p(`print(pages().take(«2⇒3»).toList());`,`Iterable<int> pages() sync* {
  for (var n = 1; ; n++) {
    yield n;
  }
}`),'只消费前三页。','[1, 2, 3]','在 yield 之前打印日志，观察 take(0) 是否启动生成器。',
'yield 之后何时继续？','消费者请求下一项时','永远立即继续','程序退出时','迭代器保留暂停的位置。'),
d('async* 与 await for',17,
'async* 返回 Stream，可在生成每一项以前等待异步工作。await for 按收到的顺序处理数据，流结束后才执行循环下面的语句。',
'yield* 把另一条流的事件转发到当前流中。这里先发一页，再转发后续两页，消费者无需知道来源变化。',
'普通 yield 发送一个值。要逐个转发 Stream 的事件需要 yield*。',
a(`var sum = 0;
await for (final page in load()) {
  sum += page;
}
print(sum);`,`Stream<int> load() async* {
  yield 1;
  «yield⇒yield*» Stream.fromIterable([2, 3]);
}`),'把后续流逐项转发。','6','在循环内收到 2 时 break，观察总数和生成器 finally。',
'async* 的返回类型是什么？','Stream<T>','Future<List<T>>','Iterable<T>','生成器可以在不同时间交出多项。'),
d('订阅与主动取消',18,
'listen 返回 StreamSubscription，可以暂停、恢复和取消。取消表示这个消费者不再收数据。close 则由生产者声明后续没有新事件。',
'await cancel() 让清理有机会完成。示例用 first 接收第一项后结束该次订阅，用 onCancel 观察资源释放。',
'单订阅流在结束后也不能再次 listen。需要重放时应重建流或保存数据。',
a(`final c = StreamController<int>(onCancel: () => print('释放'));
final value = c.stream.«last⇒first»;
c.add(7);
c.add(9);
await c.close();
print(await value);`,'',`import 'dart:async';`),'只读取第一项并释放订阅。','释放\n7','换成 broadcast 再加一个监听者，记录最后一位离开时的行为。',
'谁负责关闭控制器？','拥有控制器的生产者','任意订阅者','每个事件本身','取消订阅只表达一个消费者的意图。'),
d('串行异步转换',18,
'在 map 中返回 Future 会得到装着 Future 的流。asyncMap 会等待每次异步转换，再把实际值加入输出流，维持事件顺序。',
'转换期间上游订阅可被暂停。广播源未必随单个订阅者停下，数据可能在订阅缓冲中积累。高频输入需要限量策略。',
'串行转换保证顺序，也可能让慢请求拖住后面的数据。',
a(`final input = Stream.fromIterable([1, 2, 3]);
final out = input.«map⇒asyncMap»((n) async => n * 2);
print(await out.toList());`),'收集实际数值。','[2, 4, 6]','给首项添加延迟，比较 map 与 asyncMap 得到的元素类型。',
'asyncMap 在当前转换未结束时如何处理后续值？','等待当前转换','跳过当前项','改变值的类型为字符串','转换按序完成。'),
d('错误事件与恢复',19,
'流可以包含数据事件、错误事件以及最后的完成事件。单个转换抛出的错误会变成错误事件。handleError 可以选择性处理并继续消费后续数据。',
'这里用类型过滤器只处理格式问题。无法识别的错误继续向下游传播，避免隐藏程序缺陷。',
'await for 遇到未处理错误会退出该循环。需要逐项恢复时应在流中处理或把错误建模为数据。',
a(`final valid = Stream.fromIterable(['3', 'x', '5'])
    .map(int.parse)
    .handleError((Object e) => print('跳过'),
        test: (e) => e is «StateError⇒FormatException»);
print(await valid.toList());`),'忽略格式错误，保留其余记录。','跳过\n[3, 5]','把错误和行号记到单独列表中，比较静默忽略与可追溯导入。',
'handleError 的 test 返回 false 时怎样？','错误继续传递','流变成空列表','重新解析','过滤器只负责选出当前处理器要接收的错误。'),
]),
chapter(9, '并行计算与文件', 'Isolate 消息、路径与分块读取', [
d('Isolate.run 与结果传回',19,
'同一 isolate 内的长同步循环会占用事件循环。原生 Dart 可以用 Isolate.run 让计算在新 isolate 中完成，再以 Future 接收结果。',
'这里的求和只是观察机制。小任务的启动和传输成本可能超过计算本身，实际拆分前应测量耗时。',
'闭包可能意外捕获大对象或无法发送的资源。尽量使用只接收必要输入的函数。此例面向 Dart VM。',
a(`final result = await Isolate.run(() => total(100));
print(result);`,`int total(int limit) {
  var sum = 0;
  for (var i = 1; i «<⇒<=» limit; i++) {
    sum += i;
  }
  return sum;
}`,`import 'dart:isolate';`),'让工作 isolate 把上界也算进去。','5050','用 Stopwatch 比较普通调用、Isolate.run 和直接公式，避免把启动耗时算成算法开销。',
'为什么普通 async 仍会卡住界面？','长同步循环仍占当前 isolate','Future 不支持数字','异步函数一定更慢','等待与并行计算是两个问题。'),
d('独立状态与消息传递',18,
'不同 isolate 有独立的可变状态。在工作端修改顶层变量不会更新主端变量。需要把计算结果显式传回，再由拥有该状态的一端应用。',
'这个例子先在主端写 4，工作端从自己的初始值 0 开始递增。比较两次读数，可以看清变量同名和状态共享的区别。',
'不要用顶层单例在多个 isolate 间做互斥或传递会话。',
a(`count = 4;
final next = await Isolate.run(() => ++count);
print([count, next]);
count = «count⇒next»;
print(count);`,'int count = 0;',`import 'dart:isolate';`),'明确用返回值更新主端。','[4, 1]\n1','把 4 作为局部输入传到闭包里，加一后返回，比较结果。',
'工作端能直接写入主端全局变量吗？','不能','始终可以','仅限 int','每个 isolate 拥有自己的可变状态。'),
d('SendPort 与请求协议',21,
'ReceivePort 提供消息流，对应的 SendPort 可以跨 isolate 发送数据。把请求编号和输入装入记录，返回时带回编号，调用方就能关联结果。',
'示例创建一次性工作端，主端等待首条消息并关闭端口。实际服务还应建立错误通道、退出监听以及超时策略。',
'工作端异常退出并不会自动补发业务回复。没有超时的等待可能长期挂起。',
a(`final port = ReceivePort();
try {
  await Isolate.spawn(worker, (port.sendPort, 7));
  print(await port.first.timeout(const Duration(seconds: 5)));
} finally {
  port.close();
}`,`void worker((SendPort, int) request) {
  final (reply, id) = request;
  reply.send((«0⇒id», 'ok'));
}`,`import 'dart:isolate';`),'原样返回请求编号。','(7, ok)','发送两种请求并按编号匹配响应，模拟一条超时。',
'把 SendPort 交给工作端有什么用？','让它能向接收端回信','共享整个内存','复制所有文件','发送能力与接收端的生命周期分离。'),
d('临时目录与文件生命周期',18,
'dart:io 提供异步文件接口。临时目录由系统分配，独立示例彼此不覆盖。用目录 URI 解析相对路径能避免手写平台分隔符。',
'先等待写入完成再读取，finally 只清理由本次调用创建的临时文件和空目录。持久数据应该选择明确的应用目录。',
'写入默认模式会替换旧内容。追加日志需显式使用 FileMode.append。不要将外部文件名直接拼进路径。',
a(`final dir = await Directory.systemTemp.createTemp('moma_');
final file = File.fromUri(dir.uri.resolve('note.txt'));
try {
  await file.writeAsString('海');
  await file.writeAsString('风', mode: FileMode.«write⇒append»);
  print(await file.readAsString());
} finally {
  if (await file.exists()) await file.delete();
  await dir.delete();
}`,'',`import 'dart:io';`),'第二次写入时保留已有内容。','海风','在读取前主动抛出异常，验证 finally 仍能完成清理。',
'为什么等待第一次写入？','确保后续操作看到确定顺序','自动压缩','保证永久备份','异步完成前不应假设数据已可读。'),
d('跨分块解码与逐行读取',19,
'文件流每次交出一段字节，边界不保证落在换行或完整字符上。先用 utf8.decoder 维护跨块状态，再让 LineSplitter 识别换行。',
'示例故意拆开一个中文字符。转换器会暂存未完成序列，下一块到来后再输出。末行没有换行也能在流结束时得到。',
'逐行读取仍可能遇到超长单行。处理不受控文件时应限制总长度及单行长度。',
a(`final bytes = utf8.encode('书\\n海');
final chunks = Stream.fromIterable([bytes.take(1).toList(), bytes.sublist(1)]);
final lines = chunks.transform(utf8.decoder)
    .transform(const «HtmlEscape⇒LineSplitter»());
print(await lines.toList());`,'',`import 'dart:convert';`),'按逻辑行切分已解码字符。','[书, 海]','把切分点逐一移动，比较每个位置得到的行列表。',
'为什么先解码再切行？','分块可能切到多字节字符中间','行号必须从一开始','文件流不支持异步','转换器能延续上一块的字符状态。'),
]),
]

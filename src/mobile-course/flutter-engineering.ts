import { chapter, flutter as f, screen as s, stateful as state } from './lab.ts'

export const engineering = [
chapter(10, '平台能力与存储', '资源、通道、状态恢复和本地偏好', [
f('打包资源与异步读取',17,
'pubspec.yaml 的 flutter.assets 列出随应用打包的资源。路径相对工程根目录，缩进决定配置层级。打开工程文件面板，核对 assets/tip.txt 和声明。',
'rootBundle.loadString 按逻辑键读取 UTF-8 文本。这里在点击时读取，成功与失败都提供反馈。添加资源后运行 flutter pub get，并完整重启验证。',
'随包资源适合放内置模板。用户修改的数据应另写入应用可写目录或存储服务。',
{'assets/tip.txt':'每天读五页','lib/main.dart':state("String label = '加载提示';",`return FilledButton(onPressed: () async {
  try {
    final text = await rootBundle.loadString('assets/«tips⇒tip».txt');
    if (mounted) setState(() => label = text.trim());
  } on FlutterError {
    if (mounted) setState(() => label = '资源缺失');
  }
}, child: Text(label));`,`import 'package:flutter/services.dart';`)},
'修复资源键，使其与声明一致。','点击按钮显示每天读五页。','故意错写 YAML 层级与资源路径，区分构建时报错和运行时找不到键。',
'资源键相对于哪里？','项目根目录','当前屏幕','系统下载文件夹','资源清单按工程路径建立逻辑映射。'),
f('剪贴板与平台服务',17,
'Clipboard 通过平台服务交换数据。用户点击后再写入指定文字，等待完成后显示反馈。缺少平台实现、浏览器权限限制等情况都需要可理解的失败提示。',
'ClipboardData 描述待写入的内容。样例只写入用户眼前的公开文字。不要在页面打开时自动读取剪贴板。',
'复制操作会替换用户原有剪贴板内容。不要把凭据或隐私数据自动复制出去。',
state("String notice = '复制书名';",`return FilledButton(onPressed: () async {
  try {
    await Clipboard.setData(const ClipboardData(text: '«⇒海风»'));
    if (mounted) setState(() => notice = '已复制');
  } catch (_) {
    if (mounted) setState(() => notice = '请手动复制');
  }
}, child: Text(notice));`,`import 'package:flutter/services.dart';`),
'让明确的点击操作复制书名。','点击后显示已复制，粘贴到空白文本框可见海风。','模拟平台调用失败，保留手动复制入口并避免虚假的成功提示。',
'为什么等待 setData？','确认平台调用完成','生成随机书名','阻塞整个系统','平台通道是异步的，失败也需要处理。'),
f('MethodChannel 与错误边界',21,
'MethodChannel 用通道名找到平台处理器，用方法名选择操作，参数和返回值需要两端遵守同一编解码约定。适合桥接现有原生能力。',
'本节只写 Flutter 客户端，故意不注册原生端，验证缺少插件时的回退。接入 Android 时在 configureFlutterEngine 用相同通道注册处理器，每个调用完成一次 result。',
'MissingPluginException 表示未找到实现。PlatformException 表示平台有实现但报告失败。不能把两者都解释为成功。',
state(`String label = '查询设备';
static const channel = MethodChannel('dev.moma/reader');`,`return FilledButton(onPressed: () async {
  String value;
  try {
    value = await channel.invokeMethod<String>('device') ?? '未知';
  } on MissingPluginException {
    value = '«已连接⇒此平台未接入»';
  } on PlatformException {
    value = '查询失败';
  }
  if (mounted) setState(() => label = value);
}, child: Text(label));`,`import 'package:flutter/services.dart';`),
'没有注册原生处理器时给出准确提示。','当前示例点击后显示此平台未接入。','用测试 messenger 注册模拟处理器，返回一个字符串，再模拟 PlatformException。',
'必须由两端共同约定什么？','通道、方法名和数据格式','页面配色','按钮位置','平台桥接是一份双边协议。'),
f('RestorationMixin 恢复界面',20,
'系统回收进程时，Flutter 可以通过状态恢复机制保存少量临时界面数据。根应用提供 restorationScopeId，子状态提供局部标识，再注册可恢复属性。',
'restoreState 可能调用多次。RestorableInt 承载页码，注册键决定恢复时如何找到旧值。释放时同步处置该属性。',
'界面恢复不保证在用户主动清除数据后恢复，重要书单还需要独立持久化。',
state(`final page = RestorableInt(0);
@override
String get restorationId => 'reader';
@override
void restoreState(RestorationBucket? oldBucket, bool initialRestore) {
  «// 注册页码⇒registerForRestoration(page, 'page');»
}
@override
void dispose() {
  page.dispose();
  super.dispose();
}`,`return FilledButton(
  onPressed: () => setState(() => page.value++),
  child: Text('页码 \${page.value}'),
);`).replace('extends State<Demo> {','extends State<Demo> with RestorationMixin {').replace('debugShowCheckedModeBanner:',"restorationScopeId: 'moma',\n      debugShowCheckedModeBanner:"),
'在恢复钩子注册页码。','点击后页码增加，使用测试的 restartAndRestore 可恢复已注册值。','在组件测试中点击两次再调用 restartAndRestore，比较改键前后的结果。',
'这种机制最适合什么？','临时页码或选中项','大型图片库','永久账目备份','恢复槽用于少量临时状态。'),
f('SharedPreferencesAsync 本地保存',20,
'在 Flutter 工程运行 flutter pub add shared_preferences，或直接使用本节 pubspec.yaml。SharedPreferencesAsync 通过异步接口读取平台存储，适合少量普通偏好。',
'保存和读取共用稳定键，缺失时返回默认值。用版本后缀管理格式升级。写入完成后再反馈，跨过 await 后检查 mounted。',
'偏好存储不提供关键数据的事务保证，不用于密码和唯一备份。单测应使用替身，设备验证仍要覆盖真实插件。',
state(`final prefs = SharedPreferencesAsync();
String text = '尚未读取';
Future<void> run(bool write) async {
  try {
    if (write) await prefs.setString('theme.v1', '夜读');
    final value = await prefs.getString('«style⇒theme».v1');
    if (mounted) setState(() => text = value ?? '默认');
  } catch (_) {
    if (mounted) setState(() => text = '存储不可用');
  }
}`,`return Column(mainAxisSize: MainAxisSize.min, children: [
  Text(text),
  TextButton(onPressed: () => run(true), child: const Text('保存夜读')),
  TextButton(onPressed: () => run(false), child: const Text('读取偏好')),
]);`,`import 'package:shared_preferences/shared_preferences.dart';`),
'统一读写键。','保存夜读后关闭应用，再次启动并点读取偏好，应显示夜读。','更换一个全新键测试无存档分支，比较同一应用升级后键名变化的影响。',
'为什么要区分缺失和写入失败？','只有缺失适合静默采用默认值','两者完全相同','失败会自动重试','存储故障需要反馈，避免误以为已经保存。'),
]),
chapter(11, '测试、性能与发布', '从组件测试到 Android 和 Windows 交付', [
f('第一个 Widget 测试',19,
'打开工程文件查看 lib/main.dart。testWidgets 提供测试绑定与 WidgetTester。pumpWidget 挂载真实组件，Finder 描述要查找的子树或文本，expect 验证数量。',
'在工程根目录执行 flutter test。这里通过测试文件定位组件契约。先看失败消息中的 expected 和 actual，再对照产品内容修改断言。',
'不要为了让测试通过而无条件放宽数量。先判断界面和预期哪一方违反需求。',
{'lib/main.dart':s("const Text('我的书架')"),'test/widget_test.dart':`import 'package:flutter_test/flutter_test.dart';
import '../lib/main.dart';

void main() {
  testWidgets('显示唯一书架标题', (tester) async {
    await tester.pumpWidget(const Lab());
    expect(find.text('«书房⇒我的书架»'), findsOneWidget);
  });
}`},'核对产品标题“我的书架”。','运行 flutter test 时标题断言通过。','多放一个同名文本，查看 findsOneWidget 的失败消息，再用 Key 缩小查找范围。',
'pumpWidget 的作用是什么？','挂载并推进测试界面','上传应用','只读文件名','测试绑定会实际构建对应 Widget 树。'),
f('动作、帧与回归断言',20,
'tester.tap 派发点击事件。setState 标记需要重建，测试还要显式 pump 推进帧才能观察新文字。测试时钟允许精确推进动画时间。',
'除了新结果，还要验证原结果消失。两条断言可以发现计数器意外叠加了两份文本的问题。',
'无限旋转动画会让 pumpAndSettle 一直等待，优先使用明确帧数或时长。',
{'lib/main.dart':state('int n = 0;',`return FilledButton(onPressed: () => setState(() => n++),
    child: Text('$n 页'));`),'test/widget_test.dart':`import 'package:flutter_test/flutter_test.dart';
import '../lib/main.dart';

void main() {
  testWidgets('阅读进度前进一页', (tester) async {
    await tester.pumpWidget(const Lab());
    await tester.tap(find.text('0 页'));
    «// 推进一帧⇒await tester.pump();»
    expect(find.text('1 页'), findsOneWidget);
    expect(find.text('0 页'), findsNothing);
  });
}`},
'在点击后推进一帧再验证。','执行 flutter test，进度从 0 页更新为 1 页。','再点击一次，验证 2 页。引入 300 毫秒动画并检查中间帧。',
'点击之后为什么还要 pump？','推进待构建的帧','注册插件','重置整个测试进程','事件派发与帧绘制是分开的步骤。'),
f('用 DevTools 分析慢帧',20,
'在目标设备以 flutter run --profile 启动，打开 DevTools Performance。观察帧时间，60 Hz 的一帧约 16.7 毫秒，120 Hz 约 8.3 毫秒。分别查看 UI 构建与光栅化成本。',
'RepaintBoundary 让子树具有独立绘制边界。适合更新频率与周边不同的复杂区域。示例提供一个可以反复拖动的场景，使用重绘彩虹对比边界内外。',
'额外图层可能提高内存与合成开销。先保留基线，不能把加边界直接当作变快的证据。',
state('double v = 0;',`return Column(mainAxisSize: MainAxisSize.min, children: [
  const «Center⇒RepaintBoundary»(child: FlutterLogo(size: 120)),
  Slider(value: v, onChanged: (x) => setState(() => v = x)),
  Text(v.toStringAsFixed(2)),
]);`),'给静态标志添加独立绘制边界。','滑块与数字更新，标志保持静止。是否改善帧耗时需实测。','录制同一设备同一路径的两段时间线，比较慢帧数量和图层开销。',
'RepaintBoundary 主要影响哪个阶段？','绘制','HTTP 请求','Dart 源码下载','它划分绘制区域，不能自动消除所有重建。'),
f('平台适配与构建模式',18,
'debug 用于开发和热重载，profile 用于测量，release 用于分发。kReleaseMode 是构建常量。defaultTargetPlatform 描述目标风格，Web 目标还要结合 kIsWeb。',
'示例只在调试模式显示诊断。平台能力应从代码导入和实现层面隔离，Web 工程可用条件导入，不能只靠界面开关隐藏不兼容依赖。',
'通过 --dart-define 注入的配置会随应用分发，不要写入服务端私钥。',
s(`Column(mainAxisSize: MainAxisSize.min, children: [
  Text(kIsWeb ? 'Web' : defaultTargetPlatform.name),
  if («kReleaseMode⇒kDebugMode») const Text('诊断面板'),
])`,'',`import 'package:flutter/foundation.dart';`),
'仅在调试版展示诊断面板。','调试时可见诊断，profile 和 release 中隐藏。','分别启动 debug 和 release，核对平台文本。设计 Web 文件选择替代方案。',
'在哪个模式中衡量设备性能更合适？','profile','只用 debug','仅运行静态分析','profile 保留分析能力并接近发布配置。'),
f('Android 与 Windows 交付',21,
'先执行 flutter analyze 和 flutter test。检查 pubspec 的 version，1.2.0+8 中加号后是构建号。Android 发布前配置唯一 applicationId 和自己的发布签名，安全保管密钥。',
'flutter build apk --release 生成 APK，flutter build appbundle --release 生成 AAB。Windows 用 flutter build windows --release，分发 Release 目录中的程序、DLL 和 data，并按需要制作安装器与代码签名。',
'界面文字不能决定实际版本号。发布时还要核对产物元数据、签名、升级安装与本地数据兼容。iOS 构建需 macOS、Xcode 与相应签名。',
{
  'lib/main.dart':s(`const Text('阅读器 · 验收构建')`),
  'pubspec.yaml':`name: moma_lab
publish_to: none
version: 1.2.0+«7⇒8»
environment:
  sdk: '>=3.6.0 <4.0.0'
dependencies:
  material_ui: ^1.0.0
  flutter:
    sdk: flutter
dev_dependencies:
  flutter_test:
    sdk: flutter
flutter:
  uses-material-design: true`,
},
'上一个构建号为 7，按计划递增至 8。','页面显示阅读器验收文字，默认 Android 构建使用版本 1.2.0 和构建号 8。','分别核对 APK 元数据和 Windows 产物清单，记录首次安装、升级与卸载的预期。',
'Windows 只拿走 exe 为什么可能失败？','运行还依赖相邻库和资源','必须携带 Dart 源码','必须连接开发电脑','桌面发行需要配套运行文件。'),
]),
]

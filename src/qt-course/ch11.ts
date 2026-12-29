import { chapter } from '../course.ts'
import { lab, project, core } from './project.ts'

export const ch11 = chapter(11, '测试与发布', 'Qt Test、性能分析与多端交付', [
  lab('Qt Test 数据驱动测试', 19,
    '把输入校验拆成纯函数，方便在没有界面的环境中验证。Qt Test 会发现私有槽测试函数，在同名加 _data 的函数中声明列和数据行。每行拥有独立名称，测试失败时能直接定位边界。',
    'QFETCH 按名称取列，QCOMPARE 对比实际值和期望值。这里把最小值下方、两个端点和最大值上方都写入数据集。QTEST_APPLESS_MAIN 适合不依赖事件循环的测试。',
    '只测区间中间的正常值，很难发现小于与小于等于写反的问题。每次修复缺陷先把失败输入留下做回归。',
    project('Test', { 'main.cpp': `#include <QtTest>

bool valid(int n) { return n «>⇒>=» 1 && n <= 60; }

class MinutesTest : public QObject {
    Q_OBJECT
private slots:
    void range_data() {
        QTest::addColumn<int>("minutes");
        QTest::addColumn<bool>("ok");
        QTest::newRow("low") << 0 << false;
        QTest::newRow("start") << 1 << true;
        QTest::newRow("end") << 60 << true;
        QTest::newRow("high") << 61 << false;
    }
    void range() {
        QFETCH(int, minutes);
        QFETCH(bool, ok);
        QCOMPARE(valid(minutes), ok);
    }
};
QTEST_APPLESS_MAIN(MinutesTest)
#include "main.moc"` }, 'enable_testing()\nadd_test(NAME minutes COMMAND lab)'),
    '修正校验函数，使合法范围包含 1 和 60。',
    '四组数据均通过。也可以在构建后执行 ctest --test-dir build --output-on-failure 查看汇总。',
    '加一行负数和一行中间值，先预测结果，再运行测试验证。',
    'range_data 的主要作用是什么？', ['启动窗口', '提供参数化测试样本', '设置编译架构'], 1,
    '数据函数负责组织输入与期望，测试函数会对每一行执行。'),
  lab('QSignalSpy 验证交互', 18,
    '只验证最终文字可能漏掉重复通知。QSignalSpy 监听指定信号并记录每次调用的参数列表，能检查次数、顺序和参数。先验证 spy 已成功连接，再触发动作。',
    'QTest::mouseClick 模拟一次鼠标点击。对可选中按钮，第一次点击会切为选中。同步信号直接检查数量即可。异步结果可用 QTRY_COMPARE 在超时范围内等待条件成立。',
    '先触发再连接观察者会错过同步信号。避免用很长的固定睡眠等待，因为既慢又无法保证后台已经结束。',
    project('Widgets Test', { 'main.cpp': `#include <QtTest>
#include <QPushButton>
#include <QSignalSpy>

class ToggleTest : public QObject {
    Q_OBJECT
private slots:
    void toggle() {
        QPushButton button("Done");
        button.setCheckable(«false⇒true»);
        QSignalSpy spy(&button, &QPushButton::toggled);
        QVERIFY(spy.isValid());
        QTest::mouseClick(&button, Qt::LeftButton);
        QCOMPARE(spy.count(), 1);
        QCOMPARE(spy.first().first().toBool(), true);
    }
};
QTEST_MAIN(ToggleTest)
#include "main.moc"` }),
    '让按钮支持选中状态，使 toggle 测试通过。',
    '一次点击产生一次 toggled，参数为 true，测试报告零失败。',
    '加入第二次点击并验证第二个参数为 false，再试同值 setChecked 是否多发信号。',
    '测同步信号时在哪一步创建 spy？', ['触发动作之前', '测试结束之后', '销毁发送者之后'], 0,
    'spy 只能记录连接建立后的信号。'),
  lab('断点、日志与性能分析', 18,
    '排查卡顿先复现，再确定耗时是在计算、I/O 还是绘制。Creator 调试模式可以在槽里下断点，结合调用栈和局部变量判断触发来源。QLoggingCategory 用分类开关保留可重复的观察点。',
    'QElapsedTimer 可围住可疑区间。QML 界面再用 Creator 的 QML Profiler 查看绑定重算、JavaScript、对象创建和帧耗时。优化后在相同数据、构建配置与设备上多次比较。',
    '不要在测量循环内逐条打印日志。调试构建的绝对耗时不能代表发布构建，也不要把个人数据写进日志。',
    core(`QElapsedTimer clock;
clock.start();
QList<int> values;
values.reserve(100000);
for (int i = 0; i < 100000; ++i) values.append(i);
qint64 elapsed = clock.«elapsed⇒nsecsElapsed»();
qCInfo(perf) << values.size() << elapsed << "ns";`, `Q_LOGGING_CATEGORY(perf, "studio.performance")`),
    '把计时接口改成与输出标签 ns 一致的纳秒接口。',
    '日志分类为 studio.performance，记录 100000 个元素及本次耗时。数值随运行环境变化。',
    '在 Release 配置中重复运行并对比去掉 reserve 的版本。不要仅凭一次结果下结论。',
    '绑定频繁重算导致掉帧，优先查看什么？', ['窗口标题', 'APK 签名', 'QML Profiler 时间线'], 2,
    '时间线能把重算和帧变化对应起来，便于找到高频操作。'),
  lab('Windows 部署与插件诊断', 20,
    'Creator 能运行通常因为 Kit 配好了库和插件路径。发布时先选 Release，构建后将可执行文件、Qt 动态库、平台插件以及用到的 QML 模块一起放入独立目录。仅复制 exe 往往缺少依赖。',
    '示例用 CMake 生成部署脚本，安装目标后再执行脚本。在工程根目录用 PowerShell 执行 cmake --install build --config Release --prefix "$PWD/stage"，确保安装前缀是绝对路径。手工部署也可在对应 Kit 的命令行使用 windeployqt，QML 工程增加 --qmldir 指向源目录。',
    '把 stage 放到没有开发环境的机器验证。检查 platforms/qwindows.dll、MSVC 运行库与第三方依赖。插件加载有问题时可临时启用 QT_DEBUG_PLUGINS 查看实际查找路径。',
    project('Widgets', {
      'main.cpp': `#include <QApplication>
#include <QLabel>
int main(int argc, char **argv) {
    QApplication app(argc, argv);
    QLabel label("Ready");
    label.show();
    return app.exec();
}`,
    }, 'install(TARGETS lab RUNTIME DESTINATION bin)\nif(WIN32)\n    qt_generate_deploy_app_script(TARGET lab OUTPUT_SCRIPT deploy)\n    «# install script⇒install(SCRIPT ${deploy})»\nendif()'),
    '在 Windows 安装阶段用 install(SCRIPT …) 执行上一步生成的 deploy 脚本。',
    '在 Windows 运行安装命令后，stage 内包含程序、运行库及平台插件，程序能显示 Ready。',
    '把练习换成 Qt Quick 应用，改用 qt_generate_deploy_qml_app_script 收集 QML 导入。检查打包结果的模块目录。',
    '为什么只在开发机上启动一次还不够？', ['开发环境路径可能掩盖缺失的依赖', 'Release 文件不允许启动', '插件只在编译阶段使用'], 0,
    '干净环境更能反映用户机器上实际可找到的动态库与插件。'),
  lab('Android Kit 与版本升级', 21,
    '在安装器准备匹配版本的桌面 Qt 和 Android 目标组件。在 Creator 的 Android 设置中核对该 Qt 所需的 JDK、SDK、NDK 与目标 ABI。选择 Android Kit，使用独立构建目录，先在设备上部署调试版本。',
    'Qt 构建生成部署设置，androiddeployqt 协助收集依赖并交给 Gradle 打包。APK 用来直接安装测试，AAB 用于支持应用包的分发流程。升级时保持应用 ID 与签名兼容，提高版本代码。名称主要给用户阅读。',
    '别把签名密钥和口令写进项目。测试覆盖安装、返回键、旋转、软键盘和后台恢复。桌面 Kit 下的预览无法验证 Android 专有配置。',
    project('Quick', {
      'main.cpp': `#include <QGuiApplication>
#include <QQuickView>
int main(int argc, char **argv) {
    QGuiApplication app(argc, argv);
    QQuickView view;
    view.setResizeMode(QQuickView::SizeRootObjectToView);
    view.setSource(QUrl("qrc:/Main.qml"));
    if (view.status() == QQuickView::Error) return 1;
    view.show();
    return app.exec();
}`,
      'Main.qml': 'import QtQuick\nRectangle { width: 320; height: 480; color: "#dcfff0"; Text { anchors.centerIn: parent; text: "Studio 1.1" } }',
    }, 'qt_add_resources(lab screen PREFIX "/" FILES Main.qml)\nif(ANDROID)\n    set_target_properties(lab PROPERTIES\n        QT_ANDROID_VERSION_NAME "1.1"\n        QT_ANDROID_VERSION_CODE «10⇒11»\n    )\nendif()'),
    '已发布版本代码为 10，将新版本代码递增到 11。',
    '桌面 Kit 可预览 Studio 1.1。切到 Android Kit 构建后，检查生成清单中的版本代码是否为 11。',
    '对照两个 ABI 的构建目录，用 Android Studio 的 APK 分析器检查 lib 目录与版本信息。',
    '发布新版本除了显示名称，还应提高哪个值？', ['窗口宽度', '版本代码', 'QML 模块数量'], 1,
    '版本代码参与 Android 升级判断，显示名称可以独立调整。'),
])

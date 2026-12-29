import { chapter } from '../course.ts'
import { lab, core, widget } from './project.ts'

export const ch1 = chapter(1, '从 Kit 到窗口', '用 Qt Creator 构建第一个桌面程序', [
  lab('搭好 Qt Creator 与 Kit', 16,
    '先准备 C++17 基础。安装 Qt 6.8 桌面组件、Qt Creator、CMake、Ninja 和匹配的编译器。Windows 可选 MSVC 2022 64 位配套 C++ 工具，或选配套 MinGW。Creator 是编辑器，一个 Kit 记录一套构建和运行环境。',
    '将工程文件存到同一目录，在 Creator 打开 CMakeLists.txt，选择 Desktop Kit 并配置。按 Ctrl+B 构建，按 Ctrl+R 运行。QCoreApplication 初始化应用环境。这里同步打印后就结束，无需持续循环。QT_VERSION_STR 来自编译时头文件，qVersion() 读取运行时 Qt 库版本。',
    '不要混用 MinGW 与 MSVC 的二进制库。切换 Kit 后选择新构建目录，避免缓存继续指向其他 Qt。',
    core(`qInfo() << "headers" << QT_VERSION_STR;
qInfo() << "runtime" << «QT_VERSION_STR⇒qVersion()»;`),
    '将第二行的版本宏改为运行时查询函数。',
    '在应用程序输出中看到 headers 和 runtime 两行版本号。同一套环境下两者通常相同。',
    '在 Creator 的构建设置中找出 CMake 缓存里的 Qt6_DIR，对照 Kit 的 Qt 安装目录。',
    '哪个选择会改变编译器和目标架构？', ['更换编辑器配色', '修改窗口标题', '切换 Kit'], 2,
    'Kit 绑定编译器、设备和 Qt 版本，目标架构要与库一致。'),
  lab('CMake 如何找到 Qt 模块', 17,
    '配置阶段由 find_package 定位 Qt6 模块，生成阶段把目标关系写入构建系统，构建阶段才编译源文件并链接库。每节的可编辑文件与工程面板中的其他文件合起来构成独立项目。',
    'qt_standard_project_setup 在目标创建前启用常用自动生成步骤。qt_add_executable 声明可执行目标，target_link_libraries 通过导入目标传播头文件目录、编译定义和链接信息。Widgets 会带入它所依赖的 Gui 与 Core。',
    '只查找 Widgets 却只链接 Core，编译器通常找不到 QLabel 的头文件。配置时报找不到 Qt6Config.cmake 应先检查 Kit。',
    { ...widget('QLabel label("Studio");\nlabel.show();'), 'CMakeLists.txt': `cmake_minimum_required(VERSION 3.21)
project(StudioLab LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(Qt6 6.8 REQUIRED COMPONENTS Widgets)
qt_standard_project_setup(REQUIRES 6.8)
qt_add_executable(lab main.cpp)
target_link_libraries(lab PRIVATE Qt6::«Core⇒Widgets»)` },
    '给 lab 链接与 QLabel 匹配的 Widgets 目标。',
    '重新配置、构建并运行后，出现写着 Studio 的标签窗口。',
    '在已配置好编译器环境的终端，用对应 Qt 的 qt-cmake -S . -B build，再运行 cmake --build build，对照 Creator 的构建日志。',
    '哪条命令把库依赖交给 lab？', ['project', 'target_link_libraries', 'cmake_minimum_required'], 1,
    'find_package 负责发现模块，目标仍须声明依赖。'),
  lab('窗口、生命周期与事件循环', 14,
    'QApplication 管理 Widgets 程序的全局状态。它应当先于所有控件创建，通常在 main 里只有一个实例。纯 Qt Quick 界面常用 QGuiApplication，只有命令行任务时可用 QCoreApplication。',
    '无父控件的 QLabel 可以独立成为窗口。resize 设置初始尺寸，show 请求显示。app.exec() 接收并分发绘制、输入、关闭事件。局部变量在 exec 返回后才离开作用域，最后一个可见主窗口关闭时默认退出程序。',
    '在局部函数返回时立即销毁窗口对象，会让窗口一闪而过。阻塞主线程同样会让窗口无法重绘。',
    widget(`QLabel window("Hello, Qt");
window.setAlignment(Qt::AlignCenter);
window.resize(360, 160);
window.«hide⇒show»();`),
    '让初始隐藏的窗口显示。运行初始代码后没有可见窗口时，请在 Creator 中停止程序。',
    '窗口居中显示 Hello, Qt，拖动边缘时文字保持居中，关闭后进程退出。',
    '把窗口改成 QPushButton，移除标签专用的对齐调用，比较两者共有的 QWidget 接口。',
    '拖动窗口期间谁负责分发重绘事件？', ['编译器', '资源编译器', '主线程的事件循环'], 2,
    '显示只是一次请求，事件循环让交互持续进行。'),
  lab('第一次连接信号与槽', 15,
    '按钮知道点击发生了，却无需了解点击后应该关闭哪扇窗口。信号负责宣布变化，槽可以是一个普通成员函数。QObject::connect 用发送者、信号、接收者和处理函数建立联系。',
    '取成员地址时写 &类名::成员名。clicked 可以携带一个 bool 参数，但 close 无需接收它，Qt 允许槽忽略末尾多余参数。同线程的默认连接一般在信号发出时直接执行。',
    '写 button.close() 会立即调用函数。连接需要传递成员函数地址，让调用留到点击时。',
    widget(`QPushButton button("Finish");
button.resize(240, 80);
QObject::connect(&button, &QPushButton::«pressed⇒clicked»,
                 &button, &QWidget::close);
button.show();`),
    '改用完成点击时发出的信号，允许用户按下后移出按钮取消。',
    '在按钮内按下并移出后松开，窗口保留。在按钮内完成点击，窗口关闭。',
    '用键盘将焦点移到按钮，按空格触发一次，再用 qInfo 记录 pressed、released、clicked 的先后。',
    'clicked 有参数而 close 没有，连接为什么成立？', ['槽可以忽略尾部参数', 'close 自动获得 bool', '信号没有参数'], 0,
    '函数指针形式会检查兼容性，槽不能反过来要求信号缺失的参数。'),
  lab('Designer 与 .ui 文件', 18,
    '在 Creator 设计模式里拖入控件，设置 objectName，最后为容器应用布局。保存后的 .ui 是 XML。构建时 uic 将它生成为 ui_form.h，setupUi 用生成代码创建子控件并设置属性。',
    '这里的 class 元素决定 Ui::Form 的类型名，文件名 form.ui 决定生成头文件名。名为 label 的 QLabel 在 ui.label 中可访问。窗口拥有控件，Ui::Form 保存指向它们的访问入口。',
    '直接修改生成目录中的 ui_form.h 会在下次构建时丢失。界面结构在 Designer 改，运行时数据在 C++ 改。',
    widget('QWidget window;\nUi::Form ui;\nui.setupUi(&window);\nui.label->«setToolTip⇒setText»("Studio");\nwindow.show();', '#include "ui_form.h"', {
      'form.ui': `<ui version="4.0">
 <class>Form</class>
 <widget class="QWidget" name="Form">
  <layout class="QVBoxLayout" name="layout">
   <item><widget class="QLabel" name="label"/></item>
  </layout>
 </widget>
</ui>`,
    }),
    '将 Studio 显示在标签正文里，保留 Designer 的布局。',
    '运行后直接看到 Studio，不用悬停等待工具提示。',
    '把 label 的 objectName 改为 title，再修正 C++ 中的引用。查看构建目录中的生成头文件确认变化。',
    'setupUi 应在什么时候调用？', ['首次点击之后', '销毁窗口后', '访问生成的子控件指针之前'], 2,
    'setupUi 完成控件创建和成员赋值。'),
])

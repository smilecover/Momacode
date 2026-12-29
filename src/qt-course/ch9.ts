import { chapter } from '../course.ts'
import { lab, quick } from './project.ts'

export const ch9 = chapter(9, 'Qt Quick 入门', '用 QML 声明界面、绑定与交互', [
  lab('从 C++ 加载 Main.qml', 17,
    'Qt Quick 适合声明式界面、动画和触屏交互。QML 用对象树描述界面。import 提供类型，ApplicationWindow 是顶层窗口，Button、Label 等常用控件来自 QtQuick.Controls。',
    '打开配套工程。CMake 用 qt_add_qml_module 声明 URI 为 Studio 的模块并登记 Main.qml。C++ 的 QQmlApplicationEngine 通过 loadFromModule 找到 Main 类型。引擎负责对象的创建，事件循环负责后续交互。',
    '有根对象不代表有可见窗口。若 rootObjects 为空，先读应用输出中的导入错误，再检查文件名大小写、模块 URI 与组件依赖。',
    quick(`import QtQuick
import QtQuick.Controls

ApplicationWindow {
    width: 360
    height: 220
    visible: «false⇒true»
    title: "Studio"
    Label {
        anchors.centerIn: parent
        text: "Hello, QML"
    }
}`),
    '让顶层窗口启动时可见。',
    '显示标题为 Studio 的窗口，文字 Hello, QML 位于中央。',
    '把 Label 改成 Button 并增加 onClicked: console.log(text)，在 Creator 查看输出。',
    'loadFromModule 的第二个参数对应什么？', ['模块内公开的类型名', '本机绝对路径', '目标编译器名字'], 0,
    '这里 Main.qml 对应类型 Main，模块名与 CMake 中的 URI 一致。'),
  lab('属性绑定与更新', 16,
    'property 在对象上定义状态。把表达式赋给属性时，QML 会追踪求值时读过的属性，在它们变化时重新求值。用 id 标明引用对象，让依赖关系清楚。',
    '按钮的文字从 count 推导，点击只改 count。这样其他入口也能修改同一个状态。若在处理函数中直接给 text 赋常量，就会替换原有绑定。需要动态重建绑定时可以用 Qt.binding。',
    '不要让两个属性互相依赖并循环修改。绑定表达式要尽量短，网络请求或写文件等副作用放进明确的操作中。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    id: root
    visible: true
    width: 320; height: 200
    property int count: 0
    Button {
        anchors.centerIn: parent
        text: "Done " + «0⇒root.count»
        onClicked: root.count += 1
    }
}`),
    '用窗口属性驱动按钮文字，去掉常量 0。',
    '连续点击两次，文字从 Done 0 变为 Done 2。',
    '加一个重置按钮只修改 count。再让它直接修改第一个按钮的 text，观察绑定被替换的后果。',
    '哪个操作会保留原有文字绑定？', ['给 text 直接赋常量', '删除绑定表达式', '修改表达式依赖的 count'], 2,
    '状态变化触发绑定重算，命令式写同一个目标属性会替换绑定。'),
  lab('锚点与响应式布局', 17,
    'anchors 适合把一个项目固定到父项或兄弟项边缘。RowLayout、ColumnLayout 和 GridLayout 根据子项的尺寸提示分配空间。容器外部可用锚点，内部交给布局决定。',
    '本例让 RowLayout 横跨整窗并留出边距，输入框设置 Layout.fillWidth 获取剩余宽度，按钮保留隐式尺寸。布局会参考 implicitWidth、最小宽度和首选宽度。',
    '不要给受 Layout 直接管理的子项同时设置冲突的 anchors 或写死几何坐标。父级布局已拥有这些几何属性的控制权。',
    quick(`import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
ApplicationWindow {
    visible: true
    width: 420; height: 160
    RowLayout {
        anchors.fill: parent
        anchors.margins: 18
        spacing: 10
        TextField {
            Layout.fillWidth: «false⇒true»
            placeholderText: "Task"
        }
        Button { text: "Add" }
    }
}`),
    '让输入框横向伸展，保留按钮的自然宽度。',
    '拉宽窗口，输入框获得额外宽度，按钮靠近右边距。',
    '窗口很窄时改为 ColumnLayout，比较输入法出现时哪种排布更容易操作。',
    '谁决定 RowLayout 直接子项的位置？', ['布局容器', '文本占位符', 'id 声明'], 0,
    '子项提供尺寸偏好，布局根据可用空间安排位置。'),
  lab('组件封装与自定义信号', 19,
    '大页面应按职责拆成组件。以大写字母开头的 TaskButton.qml 定义可复用类型，required property 要求调用者提供数据。局部 id 只在其组件作用域内可用。',
    '子组件通过信号声明发生了什么，父组件处理具体行为。这里 openTask 携带标题，父窗口用 onOpenTask 接收并更新窗口标题。新文件也要在 CMake 的 QML_FILES 中注册。',
    '避免从子组件依赖外部页面的某个 id，否则换一个页面实例化时就可能缺少这项依赖。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    id: root
    visible: true
    width: 360; height: 200
    title: "Inbox"
    TaskButton {
        anchors.centerIn: parent
        caption: "Read"
        onOpenTask: function(name) { root.title = name }
    }
}`, {
      'TaskButton.qml': `import QtQuick
import QtQuick.Controls
Button {
    required property string caption
    signal openTask(string name)
    text: caption
    onClicked: openTask(«"Untitled"⇒caption»)
}`,
    }),
    '让子组件在点击时发出自己的 caption。',
    '按钮显示 Read，点击后窗口标题由 Inbox 改为 Read。',
    '在 Row 中实例化两个 TaskButton，分别传入不同标题，确认各自传出的参数正确。',
    '为什么让父组件负责修改窗口标题？', ['子组件不能定义属性', '子组件可以复用到其他上下文', 'QML 信号不能携带数据'], 1,
    '子组件只描述用户意图，外部决定如何响应，依赖更少。'),
  lab('状态切换与过渡动画', 18,
    'State 为一组相关属性命名。when 条件成立时应用 PropertyChanges，离开状态后可恢复基础属性。Transition 描述从一种状态到另一种状态的动画过程。',
    '示例把业务状态保存在 active。TapHandler 响应点击，矩形根据 active 切换颜色与缩放。NumberAnimation 插值数值属性，颜色可以使用 ColorAnimation。单个属性的普遍变化也可以通过 Behavior 处理。',
    '不要让动画承担业务计时。用户可能重复点击或关闭动画，最终业务状态应始终由数据决定。',
    quick(`import QtQuick
Window {
    visible: true
    width: 340; height: 240
    Rectangle {
        id: tile
        anchors.centerIn: parent
        width: 120; height: 80; radius: 12
        color: "#64748b"
        property bool active: false
        TapHandler { onTapped: tile.active = !tile.active }
        states: State {
            name: "selected"
            when: tile.active
            PropertyChanges { target: tile; scale: 1.3; color: "#128b65" }
        }
        transitions: Transition {
            NumberAnimation { properties: "«x⇒scale»"; duration: 250 }
        }
    }
}`),
    '让过渡动画控制实际发生变化的缩放属性。',
    '点击方块时颜色切换，方块在 250 毫秒内放大，再次点击平滑缩回。',
    '加入 ColorAnimation，与缩放并行播放。快速点击两次，确认最终状态和 active 一致。',
    '哪个对象表达选中状态最终的目标属性？', ['TapHandler', 'NumberAnimation', 'PropertyChanges'], 2,
    '状态中的属性变化描述目标，动画决定到达目标的过程。'),
])

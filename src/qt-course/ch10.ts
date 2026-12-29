import { chapter } from '../course.ts'
import { lab, quick } from './project.ts'

export const ch10 = chapter(10, 'QML 与 C++', '列表、导航、动态加载和类型注册', [
  lab('ListModel、ListView 和委托', 17,
    'ListModel 保存行和具名角色，ListView 决定滚动区域，delegate 是每行的展示模板。用 required property 显式接收同名角色，委托就能清楚说明自己依赖哪些字段。',
    '只绑定 text 可以展示标题。点击后要修改可持续的勾选状态，应更新模型的 done 角色，再由 checked 的绑定读取。委托可能被销毁或复用，业务状态不能只放在委托的局部属性里。',
    'index 是当前可见模型中的位置，删除或排序后可能变化。跨异步回调保存稳定的业务 ID，再定位对应项。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    visible: true
    width: 320; height: 240
    ListModel {
        id: tasks
        ListElement { title: "Read"; done: false }
        ListElement { title: "Build"; done: true }
    }
    ListView {
        anchors.fill: parent
        clip: true
        model: tasks
        delegate: CheckDelegate {
            required property string title
            required property bool done
            required property int index
            width: ListView.view.width
            text: title
            checked: done
            onClicked: tasks.setProperty(index, "done", «false⇒checked»)
        }
    }
}`),
    '把用户点击后的实际勾选值写回 done 角色。',
    '第一行可从未完成切为完成，第二行也能取消勾选。',
    '在标题栏绑定第一行 done 的值，再多加几十行并滚动，验证勾选状态属于模型。',
    '列表滚出屏幕后仍要保留的业务状态应该放哪里？', ['临时委托的局部变量', '模型', '鼠标事件对象'], 1,
    '视图可以按需创建或回收委托，模型负责保留数据。'),
  lab('StackView 路由与返回', 17,
    'StackView 维护一个页面栈。initialItem 是起点，push 将详情放到顶层，pop 移走顶层露出上一页。Component 描述可创建的页面，StackView 按需实例化。',
    'push 的属性对象可以在创建时传入必需参数。这样详情页不用直接访问上一页的控件。根页面的 depth 为 1，只有深度更大时才应该弹出。',
    '连续 push 返回到一个新建首页会不断累积页面。要替换当前页时可考虑 replace，回到已有页面优先 pop。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    visible: true
    width: 340; height: 220
    StackView {
        id: stack
        anchors.fill: parent
        initialItem: Button {
            text: "Open"
            onClicked: stack.push(detail, { name: "Qt" })
        }
    }
    Component {
        id: detail
        Button {
            required property string name
            text: name + " / Back"
            onClicked: stack.«clear⇒pop»()
        }
    }
}`),
    '从详情页返回时仅弹出当前页面。',
    '点击 Open 出现 Qt / Back，点击后重新看到 Open，栈深恢复为 1。',
    '用窗口标题显示 stack.depth。快速来回切换，观察过渡时 busy 的变化。',
    '为什么 clear 不适合作为普通返回操作？', ['它只能改变颜色', '它只会删除数据模型', '它会清空整个导航栈'], 2,
    '普通返回只离开当前页面，下面的历史页面应继续存在。'),
  lab('Loader 与按需创建', 16,
    '复杂设置页常驻会增加启动时创建的对象数量。Loader 持有源组件，active 为真才创建实例。关闭时释放已加载对象，重新激活会建立新实例。',
    'sourceComponent 接收 Component。这里输入值放到上层窗口，编辑时通过 textEdited 写回。再次打开面板，新的输入框从窗口读取旧值。异步加载时用 status 或 onLoaded 判断 item 是否可访问。',
    '不要长期保存已卸载的 item 指针。持久数据要上移到独立状态或模型。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    id: root
    visible: true
    width: 320; height: 220
    property string draft: ""
    Column {
        anchors.centerIn: parent
        Switch { id: toggle; text: "Edit" }
        Loader {
            active: «true⇒toggle.checked»
            sourceComponent: Component {
                TextField {
                    text: root.draft
                    onTextEdited: root.draft = text
                }
            }
        }
    }
}`),
    '让开关控制输入面板的创建和释放。',
    '打开开关输入文字，再关闭并重开，文字仍存在。',
    '去掉上层 draft 同步，观察重新加载后的内容。给 Loader 增加状态指示。',
    'active 从 true 改为 false 会怎样？', ['已加载实例被释放', '实例永久缓存', '输入内容自动写入磁盘'], 0,
    'Loader 可以保留组件定义，实例状态需要另外保存。'),
  lab('把 C++ 类型注册进 QML', 21,
    '在 QObject 派生类上使用 Q_OBJECT 与 QML_ELEMENT，把头文件加入 QML 模块所属的构建目标。Qt 的类型注册工具会处理元数据，QML 便能按类名实例化这个类型。查看工程里的 CMakeLists.txt 和 Main.qml。',
    'Q_PROPERTY 通过 READ 暴露只读值，NOTIFY 让绑定得知更新。Q_INVOKABLE 把业务操作暴露给 QML。示例让 C++ 负责累加，界面只负责触发调用和显示。',
    '只修改 C++ 成员而不通知，QML 可能一直显示旧值。使用属性而非让界面反复调用查询方法轮询。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    visible: true
    width: 340; height: 200
    Counter { id: counter }
    Button {
        anchors.centerIn: parent
        text: "Count " + counter.value
        onClicked: counter.add()
    }
}`, {
      'counter.h': `#pragma once
#include <QObject>
#include <QtQml/qqmlregistration.h>

class Counter : public QObject {
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(int value READ value NOTIFY valueChanged)
    int n = 0;
public:
    int value() const { return n; }
    Q_INVOKABLE void add() {
        ++n;
        «// notify⇒emit valueChanged();»
    }
signals:
    void valueChanged();
};`,
    }),
    '成员递增后发出属性变更信号。',
    '按钮每点击一次，文字中的计数立即加一。',
    '实现 reset 并在数值已经等于零时跳过通知，给 QML 加一个重置按钮。',
    '哪个声明把普通成员函数暴露给元对象调用？', ['Q_UNUSED', 'Q_ASSERT', 'Q_INVOKABLE'], 2,
    '可调用方法由元对象系统描述，QML_ELEMENT 再让类型可以被模块发现。'),
  lab('C++ 模型的角色名', 21,
    '比起把整份列表重复转成 JavaScript 数组，大数据源更适合按索引和角色读取。把 QAbstractListModel 子类暴露给 QML，复用 Widgets 章节学习的模型协议。',
    'roleNames 建立整数角色到 QML 属性名的映射。data 接受整数角色，委托通过 required property string caption 接收具名数据。角色值与角色名需要同一份约定。',
    '角色名大小写必须一致。若委托只有空白，检查行数、视图尺寸、角色映射和运行时 required property 警告。',
    quick(`import QtQuick
import QtQuick.Controls
ApplicationWindow {
    visible: true
    width: 320; height: 200
    ListView {
        anchors.fill: parent
        model: Lessons {}
        delegate: Label {
            required property string caption
            text: caption
            padding: 10
        }
    }
}`, {
      'lessons.h': `#pragma once
#include <QAbstractListModel>
#include <QtQml/qqmlregistration.h>

class Lessons : public QAbstractListModel {
    Q_OBJECT
    QML_ELEMENT
    enum { Caption = Qt::UserRole + 1 };
    QStringList rows{"Core", "Quick"};
public:
    int rowCount(const QModelIndex &p = {}) const override {
        return p.isValid() ? 0 : int(rows.size());
    }
    QHash<int, QByteArray> roleNames() const override {
        return {{Caption, "«title⇒caption»"}};
    }
    QVariant data(const QModelIndex &i, int role) const override {
        if (!checkIndex(i, CheckIndexOption::IndexIsValid) ||
            role != Caption) return {};
        return rows.at(i.row());
    }
};`,
    }),
    '把角色映射为委托显式要求的 caption。',
    '列表展示 Core 和 Quick 两行，应用输出中没有未初始化的 caption 警告。',
    '加入时长角色 minutes，并在委托中声明另一个必需属性。尝试用 dataChanged 更新时长。',
    '把整数角色翻译成 QML 属性名的是哪个方法？', ['rowCount', 'roleNames', 'setParent'], 1,
    '模型通过 roleNames 对外描述角色名，data 再按角色返回具体值。'),
])

import { chapter } from '../course.ts'
import { lab, widget } from './project.ts'

export const ch3 = chapter(3, 'Widgets 界面', '布局、校验、主窗口与对话框', [
  lab('让布局分配剩余空间', 15,
    '布局把父容器的可用区域减去边距和间隔，再结合控件的最小尺寸、sizeHint、QSizePolicy 和伸缩因子分配空间。水平和垂直布局可嵌套，行列需要对齐时用 QGridLayout。',
    '在 QHBoxLayout 中，左侧按钮设为固定宽度，右侧输入框希望获得所有剩余宽度。addWidget 的第二个参数设置伸缩因子，addStretch 会另建一块可伸缩的空白。',
    '给受布局管理的子控件手动 setGeometry，下一次布局计算会覆盖位置。固定所有宽度也会使翻译后的长文本被截断。',
    widget(`QWidget window;
auto *row = new QHBoxLayout(&window);
auto *button = new QPushButton("Search");
button->setFixedWidth(90);
row->addWidget(button);
row->addWidget(new QLineEdit, 1);
«row->addStretch(1);⇒row->setSpacing(12);»
window.resize(480, 80);
window.show();`),
    '去掉右侧抢占空间的伸缩项，把控件之间的间距设为 12。',
    '窗口变宽时按钮保持 90 宽，输入框吃掉剩余空间。',
    '加第二个输入框并指定伸缩因子 2，缩小窗口直到最小宽度开始影响比例。',
    '谁会在窗口大小变化时重新分配子控件区域？', ['信号声明', '布局管理器', '资源系统'], 1,
    '布局管理器综合容器大小和控件约束重新计算几何位置。'),
  lab('表单校验的三个状态', 17,
    '输入任务时长时，用户可能先清空输入框再敲新数字。QValidator 区分 Invalid、Intermediate 与 Acceptable。中间状态允许继续编辑，但不能作为最终值提交。',
    'QFormLayout 配对标签与字段。QLineEdit 使用 QIntValidator 限制范围，hasAcceptableInput 查询当前值能否提交。textChanged 会覆盖键入和程序写入，textEdited 主要响应用户编辑。先初始化按钮，再订阅变化。',
    '非空字符串不等于合法数字。把字符串存入数据库前仍应检查转换是否成功及业务范围。',
    widget(`QWidget window;
auto *form = new QFormLayout(&window);
auto *minutes = new QLineEdit;
minutes->setValidator(new QIntValidator(10, 90, minutes));
auto *save = new QPushButton("Save");
save->setEnabled(false);
form->addRow("Minutes", minutes);
form->addRow(save);
QObject::connect(minutes, &QLineEdit::textChanged, save, [=] {
    save->setEnabled(«!minutes->text().isEmpty()⇒minutes->hasAcceptableInput()»);
});
window.show();`),
    '只在校验器接受最终输入时启用保存按钮。',
    '清空或输入 1 时按钮禁用，输入 10、45 或 90 时启用。',
    '改成 QSpinBox 并设置范围，对比键盘操作和错误输入时的表现。',
    '输入范围是 10 到 90，刚输入 1 时该怎样处理？', ['立即提交', '自动关窗', '允许继续输入，暂禁提交'], 2,
    '还可能输入 10 到 19，中间状态为逐步编辑保留空间。'),
  lab('QMainWindow 与共享命令', 17,
    'QMainWindow 划分中央控件、菜单栏、工具栏、停靠区和状态栏。把编辑器交给 setCentralWidget，让窗口负责它的布局和生命周期。需要复杂布局时把普通 QWidget 作为中央容器。',
    'QAction 把命令文字、图标、快捷键、可用状态和触发信号集中起来。同一个动作可以同时出现在菜单和工具栏，关闭动作后各入口一起禁用。',
    '不要给 QMainWindow 直接安装普通布局。分别创建两个同名 QAction 会让快捷键冲突，也要重复维护状态。',
    widget(`QMainWindow window;
auto *edit = new QPlainTextEdit("draft");
window.setCentralWidget(edit);
auto *clear = new QAction("Clear", &window);
clear->setShortcut(QKeySequence("Ctrl+K"));
window.menuBar()->addMenu("Edit")->addAction(clear);
window.addToolBar("Tools")->addAction(«"Clear"⇒clear»);
QObject::connect(clear, &QAction::triggered, edit, &QPlainTextEdit::clear);
window.statusBar()->showMessage("Ready");
window.show();`),
    '让工具栏复用菜单里已有的 clear 动作。',
    '菜单、工具栏和 Ctrl+K 都能清空文本。每次测试前先输入内容。',
    '连接 textChanged，在编辑器为空时禁用 clear，检查三个入口能否同步变化。',
    '什么对象适合保存多个入口共享的快捷键？', ['QStatusBar', 'QAction', 'QLayout'], 1,
    '动作集中管理命令状态，各展示位置复用它。'),
  lab('非阻塞对话框与结果', 16,
    '对话框需要决定是否阻止用户继续操作父窗口，也需要决定调用方是否等待结果。open 显示窗口模态对话框并立即返回，随后用 accepted、rejected 或 finished 获取结果。',
    '这里在堆上创建对话框，把按钮作为父对象，关闭后用 WA_DeleteOnClose 清理。只有确认才改变主按钮文字，取消或按 Esc 都保留原内容。',
    '把局部栈对象交给 open 后马上离开函数会导致对话框被销毁。exec 会启动嵌套事件循环，使用时要考虑重入。',
    widget(`QPushButton button("Rename");
QObject::connect(&button, &QPushButton::clicked, &button, [&button] {
    auto *dialog = new QInputDialog(&button);
    dialog->setAttribute(Qt::WA_DeleteOnClose);
    dialog->setLabelText("Title");
    QObject::connect(dialog, &QDialog::«rejected⇒accepted», &button, [dialog, &button] {
        button.setText(dialog->textValue());
    });
    dialog->open();
});
button.show();`),
    '仅在按下确定后应用新的标题。',
    '输入 Qt 并确认，按钮变为 Qt。再次输入 Rust 后取消，按钮仍显示 Qt。',
    '增加 trimmed 与空值判断。比较 Esc、关闭按钮和确定三种操作。',
    'open 返回后对话框为何仍在？', ['open 阻塞了主线程', '局部指针延长了生命周期', '对象在堆上，生命周期由父对象和关闭策略管理'], 2,
    '指针变量和指向的对象具有不同的生命周期。'),
  lab('QSS、焦点与无障碍', 16,
    'Qt Style Sheets 可以按控件类型、对象名和伪状态设置外观。QPushButton#save 只选 objectName 等于 save 的按钮。需要全局视觉时用应用样式表，仅影响局部时设置在容器上。',
    '键盘用户依赖清楚的焦点轮廓。用 :focus 提供边框，保持基本状态和聚焦状态的边框宽度一致，避免控件内容跳动。accessibleName 为辅助技术说明操作目的。',
    'QSS 只支持 Qt 定义的属性和选择器。不要依靠纯颜色传达错误，也不要为了隐藏焦点框禁用键盘焦点。',
    widget(`QWidget window;
auto *box = new QVBoxLayout(&window);
auto *save = new QPushButton("Save");
save->setObjectName("save");
save->setAccessibleName("Save draft");
box->addWidget(new QLineEdit);
box->addWidget(save);
window.setStyleSheet(
    "QPushButton#save { padding: 8px; border: 2px solid gray; }"
    "QPushButton#save:«hover⇒focus» { border-color: #00886a; }");
window.show();`),
    '将突出边框的条件从鼠标悬停改为获得焦点。',
    '用 Tab 从输入框切换到按钮，边框变绿。移回输入框，按钮边框恢复灰色。',
    '给禁用状态增加文字和背景反馈，再在深色系统主题中检查可读性。',
    '哪个属性与 #save 选择器对应？', ['objectName', 'accessibleName', 'windowTitle'], 0,
    '对象名供选择器和对象查找使用，无障碍名称服务于辅助技术。'),
])

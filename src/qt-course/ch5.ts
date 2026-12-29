import { chapter } from '../course.ts'
import { lab, widget } from './project.ts'

export const ch5 = chapter(5, '模型与视图', '列表、编辑、筛选与自定义委托', [
  lab('一个模型驱动两个视图', 15,
    '模型管理数据，视图决定如何排布，委托负责每一项的绘制和编辑。少量固定项可以用 QListWidget，需要多处同步时优先选择 QListView 与独立模型。',
    'QStringListModel 将一列字符串暴露给视图。两个视图共享模型后，一个视图的编辑会通过模型通知刷新另一个。各视图默认仍有自己的选择模型。',
    'setModel 通常不转移模型所有权。保证模型至少与使用它的视图一样长寿，或明确设置合适的父对象。',
    widget(`QStringListModel model(QStringList{"Qt", "C++"});
QWidget window;
auto *row = new QHBoxLayout(&window);
auto *left = new QListView;
auto *right = new QListView;
row->addWidget(left);
row->addWidget(right);
left->setModel(&model);
right->setModel(«nullptr⇒&model»);
window.show();`),
    '让右侧视图也绑定现成的模型。',
    '两列显示相同课程，双击左侧修改 Qt 并回车，右侧文字一起更新。',
    '用 right->setSelectionModel(left->selectionModel()) 共享选择模型，再比较选中状态。',
    '共享数据之后，选中行默认也会自动相同吗？', ['不会，选择模型仍独立', '会，选择始终属于数据', '仅在第一行相同'], 0,
    '数据与选择由不同对象管理，可以分别共享。'),
  lab('索引、角色与稳定标识', 16,
    'QModelIndex 包含模型、行列等定位信息。视图按角色询问同一索引的不同数据。DisplayRole 面向显示，ToolTipRole 面向提示，自定义业务编号可从 UserRole 起分配。',
    'QStandardItemModel 可以先存条目再接入视图。这里两行同名但编号不同，双击时读取自定义角色，即便用户修改名称也能定位业务记录。',
    '行号会随插入、排序而变化。跨会话保存业务 ID，需要在模型内部长期跟踪一项时再考虑 QPersistentModelIndex。',
    widget(`QStandardItemModel model;
for (int id : {17, 42}) {
    auto *item = new QStandardItem("Qt");
    item->setData(id, Qt::UserRole);
    model.appendRow(item);
}
QListView view;
view.setModel(&model);
QObject::connect(&view, &QListView::doubleClicked, &view,
    [](const QModelIndex &idx) { qInfo() << idx.data(Qt::«DisplayRole⇒UserRole»).toInt(); });
view.show();`),
    '双击时取条目的业务编号。',
    '依次双击两行，调试输出分别出现 17 和 42。',
    '给每个条目增加不同的 ToolTipRole，再用鼠标悬停检查。',
    '排序后恢复一条业务记录应保存什么？', ['当前行号', '稳定的业务编号', '屏幕纵坐标'], 1,
    '展示位置会变，业务编号可以在重建模型后重新查找。'),
  lab('自定义列表与插入通知', 20,
    '继承 QAbstractListModel 至少实现 rowCount 与 data。平面列表的有效父节点没有子行。检查索引和角色后返回 QVariant，对不支持的请求返回无效值。',
    '行结构变化需要成对通知。追加一项前记下原长度作为新行号，beginInsertRows 声明将插入的闭区间，修改存储后调用 endInsertRows。只修改已有值则发出 dataChanged。',
    '把 endInsertRows 放在修改数据之前，观察者在收到通知时就会读到旧长度。普通列表追加也不需要重置整个模型。',
    widget(`Tasks model;
QListView view;
view.setModel(&model);
view.show();
QTimer::singleShot(500, &model, [&model] { model.add("Review"); });`, `class Tasks : public QAbstractListModel {
    QStringList tasks{"Read"};
public:
    int rowCount(const QModelIndex &p = {}) const override {
        return p.isValid() ? 0 : int(tasks.size());
    }
    QVariant data(const QModelIndex &i, int role) const override {
        if (!checkIndex(i, CheckIndexOption::IndexIsValid) ||
            role != Qt::DisplayRole) return {};
        return tasks.at(i.row());
    }
    void add(const QString &title) {
        int row = rowCount();
        beginInsertRows({}, row, row);
        tasks.«prepend⇒append»(title);
        endInsertRows();
    }
};`),
    '使实际插入位置与声明的尾行一致。',
    '先显示 Read，约半秒后在末尾出现 Review。',
    '改为一次追加两行，计算首尾行号。空批次直接返回，检查通知范围。',
    '已有 3 行时追加 2 行，首尾行号是多少？', ['3 和 5', '2 和 4', '3 和 4'], 2,
    '从零编号，并且 beginInsertRows 的结束行包含在范围内。'),
  lab('代理筛选与索引映射', 18,
    'QSortFilterProxyModel 改变展示顺序和可见行，不改变源容器。设置源模型后把代理交给视图，筛选文字改变时视图自动接收行变化通知。',
    '代理和源模型有独立的索引空间。筛选后看到的第 0 行可能是源模型的第 2 行。要调用源模型的删除或编辑接口，先用 mapToSource 转换并检查有效性。',
    '不要将代理行号直接传给源模型。反向映射时，已被筛掉的项可能没有有效代理索引。',
    widget(`QStringListModel src(QStringList{"HTML", "CSS", "Qt"});
QSortFilterProxyModel proxy;
proxy.setSourceModel(&src);
proxy.setFilterCaseSensitivity(Qt::CaseInsensitive);
proxy.setFilterFixedString("qt");
auto first = proxy.index(0, 0);
qInfo() << «first⇒proxy.mapToSource(first)».row();
QListView view;
view.setModel(&proxy);
view.show();`),
    '打印首个可见条目在源列表中的行号。',
    '窗口只显示 Qt，输出源行号 2。',
    '添加一个 QLineEdit，把 textChanged 接到 setFilterFixedString。试着输入不存在的名字，处理空列表。',
    '把源索引转成可见视图索引用什么？', ['mapToSource', 'mapFromSource', 'rowCount'], 1,
    '映射方向由输入索引所属的模型决定。'),
  lab('委托定制与单元格编辑', 19,
    '想让负数醒目，可以在 QStyledItemDelegate 中修改样式选项，同时保留平台主题的绘制、焦点框和编辑行为。这里重写 initStyleOption，先调基类填好文字和调色板。',
    '委托还可以重写 createEditor 创建编辑器，setEditorData 将 EditRole 写入控件，setModelData 提交给模型。编辑器应以传入的 parent 为父控件。',
    '绘制可能被频繁调用。在委托绘制中发网络请求、写回模型或创建长期控件，容易拖慢滚动甚至触发重复更新。',
    widget(`QStringListModel model(QStringList{"-8", "12", "0"});
QListView view;
view.setModel(&model);
view.setItemDelegate(new AmountDelegate(&view));
view.show();`, `class AmountDelegate : public QStyledItemDelegate {
public:
    using QStyledItemDelegate::QStyledItemDelegate;
protected:
    void initStyleOption(QStyleOptionViewItem *o, const QModelIndex &i) const override {
        QStyledItemDelegate::initStyleOption(o, i);
        if (i.data().toInt() «>⇒<» 0)
            o->palette.setColor(QPalette::Text, QColor("#cc3344"));
    }
};`),
    '只把负数的普通文字标成红色。',
    '未选中时 -8 为红色，12 和 0 保持默认颜色。把 12 改为 -12 并移开选择后它也变红。',
    '为负数加上文字提示，确保无需依赖颜色也能理解状态。',
    '编辑器里的内容通过哪个委托方法提交？', ['sizeHint', 'createEditor', 'setModelData'], 2,
    '创建控件、填入初值、提交修改是三个独立阶段。'),
])

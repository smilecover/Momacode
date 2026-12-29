import { chapter } from '../course.ts'
import { lab, core } from './project.ts'

export const ch2 = chapter(2, 'Qt 对象系统', '从字符串、对象树到自定义信号', [
  lab('QString 与 UTF-8 边界', 14,
    'QString 适合处理界面文本，QByteArray 保存一串字节。网络或磁盘给出 UTF-8 时用 fromUtf8 解码一次，发送时用 toUtf8 编码一次。编码转换放在系统边界，内部始终传 QString。',
    'QString::size 统计 UTF-16 码元。汉字“墨”占一个码元，转为 UTF-8 占三个字节。某些表情需要一对代理码元，用户看见的一个字符还有可能由多个码点组成。',
    '若把 UTF-8 当作 Latin-1 解码，字节数量可能正确，文字却已经失真。截断字节也可能切断一个字符。',
    core(`QByteArray bytes = QByteArray::fromHex("e5a2a8");
QString name = QString::«fromLatin1⇒fromUtf8»(bytes);
qInfo() << name << name.size() << name.toUtf8().size();`),
    '按 UTF-8 解码十六进制字节序列。',
    '输出“墨”、1 和 3。若终端字体不支持中文，可先核对两个长度。',
    '用带表情的名字替换输入，比较 size、toUcs4().size() 和 UTF-8 字节数。',
    '网络协议要求填写 UTF-8 载荷长度，该用哪个值？', ['QString::size()', 'toUtf8().size()', '字体宽度'], 1,
    '传输协议按字节计数，需要在编码完成后计算。'),
  lab('容器与隐式共享', 15,
    '选择容器先看访问方式。QStringList 适合按顺序展示，QHash 按键快速查询，QMap 按键有序遍历。QVariant 能承载模型中不同类型的值，读取前要明确目标类型和失败策略。',
    '很多 Qt 值类型采用隐式共享。复制列表时先共享存储，在需要写入时分离，所以改副本不会改变原件。对非 const 的哈希使用下标可能插入一个默认值，value 可以指定缺省值且不插入。',
    '不要在可能触发分离或扩容的操作前后沿用旧迭代器。对只读循环可用 std::as_const。',
    core(`QStringList original{"Qt"};
auto copy = original;
copy.append("SQL");
QHash<QString, int> scores{{"Qt", 8}};
int missing = «scores["SQL"]⇒scores.value("SQL", -1)»;
qInfo() << original.size() << copy.size() << missing << scores.size();`),
    '缺失的分数返回 -1，保持哈希表大小不变。',
    '输出 1、2、-1、1，分别对应原列表长度、副本长度、缺省分数和键数量。',
    '将原列表复制改为引用绑定，预测前两个值，再用 const 引用限制修改。',
    '修改复制得到的 QStringList 会改动原列表吗？', ['一定会', '不会，写入时可分离', '只要可用内存足够就会'], 1,
    '值语义使两个列表在逻辑上独立，隐式共享优化了复制成本。'),
  lab('QObject 父子树与 QPointer', 16,
    'QObject 用父子树表达对象归属。父对象析构时销毁仍挂在树上的子对象，子对象提前析构也会从父对象移除。无父对象的堆实例需要清晰的释放路径。',
    'QPointer 是观察 QObject 的弱引用，目标销毁时会自动变空。这里为子对象设置父对象，在局部作用域结束后检查观察指针。实际回调中应在使用它之前判空。',
    '父对象不要提前删除还在栈上等待析构的孩子。栈上创建父子时先声明父，再声明子，让析构顺序与从属关系一致。',
    core(`QPointer<QObject> observer;
{
    QObject parent;
    observer = new QObject(«nullptr⇒&parent»);
    qInfo() << parent.children().size();
}
qInfo() << observer.isNull();
delete observer.data();`),
    '把新对象挂到 parent 下，让离开作用域后观察指针自动清空。',
    '作用域内输出 1，结束后输出 true。最后一行对空指针执行 delete 没有效果。',
    '在作用域内调用 setParent(nullptr) 后再观察输出，解释最后一行何时真的执行释放。',
    'QPointer 的职责是什么？', ['感知被观察的 QObject 被销毁', '延长对象生命周期', '跨线程加锁'], 0,
    '它不拥有对象，不能代替所有权或线程同步。'),
  lab('元对象、属性与变更通知', 19,
    'Q_OBJECT 声明元对象能力。构建时 moc 为信号、属性等生成支持代码。Q_PROPERTY 把属性名、读取函数、写入函数和变更信号关联起来，让通用工具通过名字访问业务状态。',
    'setProperty 会走这里的 WRITE 函数。先比较新旧值，再更新成员，最后 emit。观察者在槽里立刻读取时就能看见新值。类写在 main.cpp 中，文件末尾引入 main.moc 配合 AUTOMOC。',
    '重复通知会造成多余刷新，双向同步时还可能循环。若链接报 vtable 错误，先检查元对象代码是否生成并参与构建。',
    core(`Counter counter;
QObject::connect(&counter, &Counter::valueChanged, &app,
                 [](int v) { qInfo() << "changed" << v; });
counter.setProperty("value", 3);
counter.setValue(3);`, `class Counter : public QObject {
    Q_OBJECT
    Q_PROPERTY(int value READ value WRITE setValue NOTIFY valueChanged)
public:
    int value() const { return n; }
    void setValue(int v) {
        if («false⇒n == v») return;
        n = v;
        emit valueChanged(n);
    }
signals:
    void valueChanged(int v);
private:
    int n = 0;
};`),
    '当原值和输入相同就提前返回，避免重复通知。',
    '连续写入两次 3，输出一次 changed 3。',
    '再写一次 4，并用 property("value").toInt() 验证元对象读到的最终值。',
    '为什么先更新成员再发信号？', ['emit 会创建新对象', 'moc 只能处理这种顺序', '直接连接的槽可能当场读取属性'], 2,
    '直接连接可能在 emit 返回之前就运行，读取端需要一致的状态。'),
  lab('Lambda 上下文与队列连接', 17,
    '带上下文的 connect 把回调和一个 QObject 的寿命绑定。发送者或上下文销毁后连接自动断开。捕获的其他裸指针仍需独立检查，异步操作优先捕获值。',
    'DirectConnection 会在发射信号的线程同步调用槽。QueuedConnection 把调用排到上下文所属线程的事件队列。本例先发信号再运行事件循环，因此队列里的槽会晚于同步日志。自定义跨线程参数需支持复制并在必要时注册元类型。',
    '排队并不创建新线程。接收端没有运行事件循环时，排队的槽无法按预期执行。',
    core(`QObject item;
QObject::connect(&item, &QObject::objectNameChanged, &app,
    [](const QString &s) { qInfo() << s; }, Qt::«DirectConnection⇒QueuedConnection»);
item.setObjectName("slot");
qInfo() << "after";
QTimer::singleShot(50, &app, &QCoreApplication::quit);
return app.exec();`),
    '将连接改为排队调用，使 after 先打印。',
    '输出 after，再输出 slot。短暂延迟后程序自行结束。',
    '把连接的上下文改为临时对象并在 exec 前销毁，观察已排队的调用是否发生。',
    '排队槽通常在哪个线程执行？', ['上下文对象所在线程', '创建信号函数的线程', '总是另开线程'], 0,
    '调用排入接收端的事件循环，线程归属决定了处理地点。'),
])

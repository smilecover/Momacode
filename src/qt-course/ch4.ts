import { chapter } from '../course.ts'
import { lab, widget } from './project.ts'

export const ch4 = chapter(4, '事件与自绘', '处理输入、绘图、动画和资源', [
  lab('事件过滤与键盘输入', 17,
    '信号描述已经发生的业务变化，QEvent 则传递按键、鼠标、尺寸等底层事件。重写控件的 keyPressEvent 可以定制自身行为。需要观察现有控件时，可安装 eventFilter。',
    '事件先经过过滤器。检查类型后再把指针转换为 QKeyEvent，识别 Esc 就清空输入框并返回 true。其他事件交还基类，保留正常的光标移动、输入法与焦点处理。',
    '对所有事件返回 true 会吞掉键入甚至绘制。过滤器必须和被观察对象处在同一个线程。',
    widget(`QLineEdit field("draft");
ClearOnEscape filter;
field.installEventFilter(&filter);
field.show();`, `class ClearOnEscape : public QObject {
    bool eventFilter(QObject *obj, QEvent *event) override {
        if (event->type() == QEvent::KeyPress) {
            auto *key = static_cast<QKeyEvent *>(event);
            if (key->key() == Qt::«Key_Return⇒Key_Escape») {
                static_cast<QLineEdit *>(obj)->clear();
                return true;
            }
        }
        return QObject::eventFilter(obj, event);
    }
};`),
    '将清空操作绑定到 Esc，把回车留给默认行为。',
    '键入任意文字后按回车内容保留，按 Esc 清空。',
    '若复用到其他控件，把对 obj 的转换改成 qobject_cast 并检查空指针，再尝试过滤两种控件。',
    '过滤器返回 true 表示什么？', ['让控件再处理一次', '删除过滤器', '这次事件已处理，停止后续派发'], 2,
    '只有明确需要拦截的事件才应该被消费。'),
  lab('QTimer 实现搜索防抖', 15,
    '连续输入会产生多次 textChanged。防抖在每次输入后重新计时，只有安静一小段时间才触发一次搜索。复用一个 QTimer，调用 start 时会重启已有计时。',
    'setSingleShot 决定到时后是否停止。回调读取此刻的输入，避免使用第一次按键时的快照。计时器依赖线程事件循环，主线程忙碌时回调可能晚到。',
    '每次输入都新建一个互不关联的 singleShot，会让所有回调依次触发。需要准确测量耗时请用 QElapsedTimer。',
    widget(`QLineEdit field;
QTimer delay;
delay.setSingleShot(«false⇒true»);
QObject::connect(&field, &QLineEdit::textChanged, &delay,
                 [&delay] { delay.start(300); });
QObject::connect(&delay, &QTimer::timeout, &field,
                 [&field] { qInfo() << field.text(); });
field.show();`),
    '让一次停顿只产生一次查询。',
    '快速连续输入 Qt6，停顿超过 300 毫秒后只打印一次完整文本。',
    '输入两个词，中间间隔一秒。再把逻辑改为定期采样，比较防抖和节流。',
    '连续调用同一个活动定时器的 start 会怎样？', ['额外创建一条线程', '从新起点计时', '立即发出 timeout'], 1,
    '重启单个计时器可以替换尚未触发的等待。'),
  lab('QPainter 绘制进度条', 19,
    '自定义 QWidget 保存进度值，paintEvent 根据当前状态重新生成像素。坐标原点在左上，横向向右，纵向向下。使用 rect 计算可用区域能适应窗口变化和设备缩放。',
    'QPainter 的画笔控制轮廓，画刷控制填充。这里先画底色，再把百分比映射到内容宽度。setValue 使用 qBound 限制输入，并用 update 请求稍后重绘，连续请求可以合并。',
    '先做整数除法会让小于 100 的比例变成 0。也不要在 paintEvent 中不断调用 update 造成重绘循环。',
    widget(`Meter meter;
meter.resize(360, 42);
meter.setValue(65);
meter.show();`, `class Meter : public QWidget {
    int value = 0;
public:
    void setValue(int v) {
        value = qBound(0, v, 100);
        update();
    }
protected:
    void paintEvent(QPaintEvent *) override {
        QPainter p(this);
        QRect bar = rect().adjusted(6, 6, -6, -6);
        p.fillRect(bar, QColor("#dceee8"));
        bar.setWidth(«value / 100 * bar.width()⇒bar.width() * value / 100»);
        p.fillRect(bar, QColor("#08785b"));
    }
};`),
    '先乘宽度再除以 100，保留 65% 对应的像素。',
    '绿色部分占内条宽度约 65%，缩放窗口仍保持这一比例。',
    '测试负值、100 和 125。用 QRectF 配合抗锯齿绘制圆角，比较极窄窗口的表现。',
    '为什么在 setter 里调用 update？', ['同步重建控件', '安排稍后的重绘', '清除数据成员'], 1,
    '绘制应当根据状态在 paintEvent 中发生，update 用来标记待重绘区域。'),
  lab('属性动画与缓动曲线', 17,
    'QPropertyAnimation 按时间在起点与终点之间插值，逐帧写入 QObject 的可写属性。QProgressBar 已公开 value 属性，因此无需自己编写绘制循环。',
    '动画对象需要活到播放结束。这里将它放在 main 的栈上，事件循环期间始终存在。duration 以毫秒计，OutCubic 让进度先快后慢，结束值由 endValue 决定。',
    '受布局管理的位置可能在下一次布局时被重置，避免让动画和布局同时写几何属性。业务进度条还要明确区分真实进度与演示动画。',
    widget(`QProgressBar bar;
bar.setRange(0, 100);
QPropertyAnimation tween(&bar, "value");
tween.setStartValue(0);
tween.setEndValue(100);
tween.setDuration(1400);
tween.setEasingCurve(QEasingCurve::«Linear⇒OutCubic»);
bar.resize(360, 40);
bar.show();
tween.start();`),
    '换成三次方减速曲线，保留原有动画时长。',
    '进度从 0 到 100，接近终点时变化更慢。',
    '分别试 InCubic 和 InOutCubic，记录半程时的进度，比较匀速与缓动。',
    '缓动曲线主要改变什么？', ['时间到插值比例的映射', '控件的父对象', '定时器所在的线程'], 0,
    '两条曲线可以拥有同一起点、终点与时长，却产生不同节奏。'),
  lab('资源系统与可翻译文本', 18,
    '资源清单 .qrc 把文件映射到应用内的虚拟路径。CMake 的 AUTORCC 让 rcc 在构建时打包资源。示例使用前缀 /studio 和别名 tip.txt，源文件重命名后仍可保持访问路径稳定。',
    'C++ 用冒号开头的路径读取，QML 常用 qrc:/ 形式。需要翻译的固定文案用 tr 或 translate 标记，交给 lupdate 提取到 .ts，翻译后由 lrelease 生成 .qm，运行时安装存活足够久的 QTranslator。',
    '资源适合内置只读内容。用户笔记要写入可写目录。动态读取的文本不会因为放进资源就自动被提取翻译。',
    widget(`QFile file("«:/tip.txt⇒:/studio/tip.txt»");
if (!file.open(QIODevice::ReadOnly)) return 1;
QLabel label(QString::fromUtf8(file.readAll()));
label.setWindowTitle(QCoreApplication::translate("Studio", "Tip"));
label.show();`, '', {
      'studio.qrc': '<RCC><qresource prefix="/studio"><file alias="tip.txt">welcome.txt</file></qresource></RCC>',
      'welcome.txt': 'Practice every day',
    }),
    '按前缀和别名修正资源路径。',
    '标题为 Tip 的窗口显示 Practice every day，从其他工作目录启动也能读取。',
    '只修改清单里的源文件名并同步重命名文件，验证 C++ 访问路径无需改变。',
    '访问打包文件时哪两部分决定逻辑路径？', ['构建目录与盘符', '窗口名与类名', '前缀与别名'], 2,
    '资源系统使用清单中的映射，避免依赖进程工作目录。'),
])

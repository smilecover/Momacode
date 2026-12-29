import { chapter } from '../course.ts'
import { lab, core, cpp } from './project.ts'

export const ch8 = chapter(8, '并发与响应', '事件循环、线程归属和任务取消', [
  lab('主线程分片与耗时测量', 16,
    '界面重绘、用户输入和许多槽共享主事件循环。长循环持续占用线程会让所有这些工作等待。可拆分的小任务每轮处理有限数量，再把控制权交回事件循环。',
    '这里用可重复触发的 QTimer 维护当前位置，每轮累加 100 个数字。QElapsedTimer 提供单调计时，用于测量实际耗时。测量真实任务时可以按时间预算决定一轮处理多少项。',
    '零间隔定时器如果长期满负荷运行，仍可能拖累界面。不要靠反复调用 processEvents 掩盖耗时槽引起的重入问题。',
    core(`QElapsedTimer clock;
clock.start();
int n = 0, total = 0, rounds = 0;
QTimer tick;
QObject::connect(&tick, &QTimer::timeout, &app, [&] {
    ++rounds;
    for (int i = 0; i < «1000⇒100» && n < 1000; ++i) total += ++n;
    if (n == 1000) {
        qInfo() << rounds << total << clock.elapsed();
        app.quit();
    }
});
tick.start(1);
return app.exec();`),
    '限制每轮最多累加 100 项。',
    '输出 10 轮和总和 500500，最后一个数是本次实际耗时。',
    '把每轮上限改为 64，计算轮数。讨论如果单项需要 2 秒，为什么还应该移到后台。',
    '分片为什么改善响应？', ['计算总量消失', '每批都会新建 CPU', '事件循环在批次之间有机会处理输入'], 2,
    '分片限制了单次占用主线程的时间。'),
  lab('QThread 与工作对象', 21,
    'QThread 对象通常生活在创建它的线程，真正的工作线程在 start 后运行。创建无父对象的 worker，再调用 moveToThread 把线程归属转入目标线程。带父对象的 QObject 不能单独移动。',
    '将 started 接到以 worker 为上下文的回调，工作完成后调用线程安全的 quit。finished 接到 worker 的 deleteLater。主线程在销毁 QThread 之前确认它已结束。界面程序应异步等待 finished，避免在日常交互中阻塞等待。',
    '直接写 worker 的普通成员调用仍在调用者线程执行。跨线程更新界面时把结果通过排队连接送回界面对象。',
    core(`QThread thread;
auto *worker = new QObject;
worker->moveToThread(&thread);
QObject::connect(&thread, &QThread::started, worker, [&thread] {
    qInfo() << (QThread::currentThread() == «qApp->thread()⇒&thread»);
    thread.quit();
});
QObject::connect(&thread, &QThread::finished, worker, &QObject::deleteLater);
QObject::connect(&thread, &QThread::finished, &app, &QCoreApplication::quit);
thread.start();
int result = app.exec();
thread.wait();
return result;`),
    '验证回调确实运行在新建的工作线程上。',
    '输出 true，工作对象得到清理，进程正常结束。',
    '额外打印 thread.thread() 和 worker 在移动后的 thread()，比较管理对象与执行线程。',
    '哪个对象决定带上下文 Lambda 的排队执行位置？', ['作为上下文传入的 QObject', '被捕获的任意变量', '源文件所属项目'], 0,
    '排队调用会在上下文所属线程处理。'),
  lab('QtConcurrent 与结果观察', 18,
    '只想并行计算一次结果时，QtConcurrent::run 默认把可调用对象提交给线程池。返回的 QFuture 表示结果可能尚未完成，QFutureWatcher 把未来状态转换为 Qt 信号。',
    '先接 finished，再调用 setFuture，避免错过很快结束的任务。后台通过值捕获拿到输入快照，完成时由主线程槽读取 result。真实业务还要设计错误返回或处理异常。',
    '在主线程刚提交任务就调用 result 会等待完成，抵消异步的意义。后台不要直接访问控件。',
    cpp('Core Concurrent', `QFutureWatcher<int> watcher;
QObject::connect(&watcher, &QFutureWatcher<int>::finished, &app, [&] {
    qInfo() << watcher.result();
    app.quit();
});
QList<int> values{2, 3, 4};
watcher.setFuture(QtConcurrent::run([values] {
    int sum = 0;
    for (int n : values) sum += «n⇒n * n»;
    return sum;
}));
return app.exec();`),
    '让线程池中的任务计算平方和。',
    '完成回调输出 29，事件循环退出。',
    '在提交后清空主线程列表，验证按值捕获的输入快照仍能得到相同结果。',
    '何时读 result 可以避免等待计算完成？', ['刚调用 run 时', '定义 watcher 之前', '收到 finished 后'], 2,
    'finished 表明任务已结束，本例无取消或异常，结果可以直接读取。'),
  lab('互斥锁与共享状态', 18,
    '两个任务修改同一个整数会发生读、改、写。如果操作没有同步，即使某次结果正确，也可能存在数据竞争。QMutex 让同一时刻只有一个执行者进入受保护区域。',
    'QMutexLocker 在构造时加锁，离开作用域自动解锁。所有访问同一可变状态的线程要遵守同一规则。示例在命令行最后等待两个任务结束，再读取总和。',
    '每个任务各用自己的锁无法保护共享值。持锁时避免等待另一个任务或调用可能回调自己的代码。',
    cpp('Core Concurrent', `QMutex mutex;
int count = 0;
auto add = [&] {
    for (int i = 0; i < 1000; ++i) {
        QMutexLocker guard(&mutex);
        count += «2⇒1»;
    }
};
auto first = QtConcurrent::run(add);
auto second = QtConcurrent::run(add);
first.waitForFinished();
second.waitForFinished();
qInfo() << count;`),
    '保留共享互斥锁，让每轮只贡献一个计数。',
    '两个任务各执行 1000 次，最后输出 2000。',
    '每个任务先在局部计数器中累加，循环后只加锁一次再合并。比较加锁次数与运行时间。',
    '为什么两个任务必须使用同一把锁？', ['为了增加线程数量', '同一把锁才能在它们之间建立互斥', '让变量自动变成常量'], 1,
    '不同锁可以同时获得，无法排除对同一数据的并发写入。'),
  lab('协作取消与进度通知', 20,
    '长任务可用带 QPromise 参数的 QtConcurrent::run。生产端报告进度并周期性检查 isCanceled，消费端用 watcher 请求取消。取消是双方的协作协议，任务需要主动寻找安全退出点。',
    '先设置进度范围，再逐步报告。只在未取消且完成时添加最终结果。finished 里先判断取消状态，再决定是否读取。本例用 QSemaphore 暂停任务，先请求取消再放行，让观察结果可重复。',
    '调用 cancel 不代表工作立即停止。不要立即销毁任务仍在引用的对象。普通 run 模式也不会自动拥有这套生产端取消逻辑。',
    cpp('Core Concurrent', `QFutureWatcher<int> watcher;
QObject::connect(&watcher, &QFutureWatcher<int>::finished, &app, [&] {
    if (watcher.isCanceled()) qInfo() << "cancelled";
    else qInfo() << watcher.result();
    app.quit();
});
QSemaphore gate;
auto future = QtConcurrent::run([&gate](QPromise<int> &p) {
    gate.acquire();
    p.setProgressRange(0, 10);
    for (int i = 1; i <= 10; ++i) {
        if (p.isCanceled()) return;
        p.setProgressValue(i);
    }
    p.addResult(10);
});
watcher.setFuture(future);
«// request cancellation⇒watcher.cancel();»
gate.release();
return app.exec();`),
    '在放行工作任务前，通过 watcher 请求取消。',
    '打印 cancelled。取消分支没有读取不存在的结果。',
    '移除立即取消的调用，在后台每轮增加短暂延时并连接 progressValueChanged，在进度到一半时取消，记录最后一次通知。',
    '收到取消请求后谁负责从计算循环安全退出？', ['界面直接销毁工作线程', '任务代码主动检查并返回', '进度条自动停止 CPU'], 1,
    '协作取消依赖工作函数检查状态并在合适位置退出。'),
])

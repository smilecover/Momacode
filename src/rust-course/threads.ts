import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(8, '线程与并发', '消息传递、共享状态与原子操作', [
  lesson(
    '线程、move 与 join', 15,
    'thread::spawn 启动独立线程并立即交回 JoinHandle。新线程可能比创建它的当前作用域活得更久，所以闭包不能随意借用局部字符串。',
    'move 把读取所需的数据带进线程。join 等待子线程退出，返回 Result，子线程发生 panic 时调用者有机会处理失败。本例把失败折成 None。',
    '只丢弃 JoinHandle 会分离线程，并不会等待它结束。主程序退出时后台任务可能尚未完成。',
    '让子线程显式 panic，观察 join 的返回值。再改成返回 Result 以区分正常业务错误和线程异常。',
    `use std::thread;
fn count(text: String) -> Option<usize> {
    let handle = thread::spawn(|| text.chars().count());
    handle.join().ok()
}`,
    ['||', 'move ||'],
    '让子线程持有输入字符串并计算字符数。',
    [['count("海风".into())', 'Some(2)'], ['count(String::new())', 'Some(0)']],
    'join 的主要作用是什么？',
    ['加速线程', '等待线程并取得结果', '复制线程'], 1,
    'JoinHandle 把等待和取得返回值这两件事交给调用者控制。',
  ),
  lesson(
    '作用域线程与切片分工', 15,
    'thread::scope 保证在作用域返回前等待其中的线程结束。因此线程可以借用外层数据，不必为了满足静态生命周期把整个向量复制出来。',
    '把切片拆成两段，分别计算局部结果，汇合时再相加。两段的长度在奇数输入时不同，也要确保中间元素恰好被处理一次。',
    '并发创建线程有调度成本。小数组上单线程常常更快，先验证结果再测量真实工作负载。',
    '对空切片、单元素、奇数长度输入分别列出左右区间。尝试让主线程直接负责右半段。',
    `use std::thread;
fn total(xs: &[i32]) -> i32 {
    let (a, b) = xs.split_at(xs.len() / 2);
    thread::scope(|s| {
        let left = s.spawn(|| a.iter().sum::<i32>());
        let right = s.spawn(|| a.iter().sum::<i32>());
        left.join().unwrap() + right.join().unwrap()
    })
}`,
    [`a.iter().sum::<i32>());
        left`, `b.iter().sum::<i32>());
        left`],
    '让右侧线程处理后半段 b，避免重复计算前半段。',
    [['total(&[1, 2, 3])', '6'], ['total(&[4])', '4'], ['total(&[])', '0']],
    '为什么作用域线程可以借用外部切片？',
    ['退出作用域前会完成汇合', '数据总被自动复制', '切片永不释放'], 0,
    '线程的存活区间受作用域约束，不会晚于所借用的数据。',
  ),
  lesson(
    '通道与关闭信号', 15,
    'std::sync::mpsc 提供多发送者、单接收者通道。send 按值交出消息，接收方取得它的所有权。要让多个生产者发送，各自克隆一个发送端。',
    '接收端迭代会持续等待，直到所有发送端都销毁且队列排空。示例显式 drop 最后一个发送端，随后可以安全地收集全部消息。',
    '在主线程保留一个闲置的发送端再等待迭代结束，可能造成永久等待。排查时列出所有 Sender 的持有者。',
    '把第二次发送移入子线程。思考同一发送者的顺序与多个发送者之间到达顺序有什么差别。',
    `use std::sync::mpsc;
fn receive(a: i32, b: i32) -> Vec<i32> {
    let (tx, rx) = mpsc::channel();
    tx.send(a).unwrap();
    tx.send(b).unwrap();
    drop(tx);
    rx.into_iter().take(1).collect()
}`,
    ['take(1).collect()', 'collect()'],
    '在已关闭发送端后收取全部消息，维持原顺序。',
    [['receive(3, 4)', 'vec![3, 4]'], ['receive(1, 1)', 'vec![1, 1]']],
    '阻塞式通道迭代正常结束需要什么条件？',
    ['收到第一条消息', '主线程休眠', '发送端全关闭且队列为空'], 2,
    '只要仍有生产者，接收方就可能等到下一条消息。',
  ),
  lesson(
    'Arc、Mutex 与临界区', 16,
    'Arc 通过原子引用计数实现跨线程共享所有权。要在共享状态中修改数字，可以组合 Mutex。lock 返回的守卫持有锁，离开作用域自动释放。',
    '把检查余票与扣减放在同一个临界区，其他线程就无法在两步之间插入修改。示例从两个工作线程累加，再 join 后读取结果。',
    '不要在持有互斥锁时等待同样需要该锁的子线程。缩短守卫的作用域，也能减少不相关任务的等待。',
    '把累加改成两个线程抢一个名额。把判断和扣减放在同一把锁里，验证只有一个线程成功。',
    `use std::sync::{Arc, Mutex};
use std::thread;
fn total(n: i32) -> i32 {
    let sum = Arc::new(Mutex::new(0));
    let mut jobs = vec![];
    for _ in 0..2 {
        let p = Arc::new(Mutex::new(0));
        jobs.push(thread::spawn(move || *p.lock().unwrap() += n));
    }
    for job in jobs { job.join().unwrap(); }
    let value = *sum.lock().unwrap();
    value
}`,
    ['        let p = Arc::new(Mutex::new(0));', '        let p = Arc::clone(&sum);'],
    '让两个线程操作同一份受互斥锁保护的计数器。',
    [['total(4)', '8'], ['total(-2)', '-4']],
    '保护共享数字的独占修改靠什么？',
    ['Mutex 守卫', 'Arc 的引用计数', 'move 关键字'], 0,
    'Arc 负责共享生存期，锁守卫提供独占访问。',
  ),
  lesson(
    'Send、Sync 与读写锁', 16,
    'Send 表示所有权可安全地移交到另一线程。Sync 表示共享引用可以安全地在线程间传递，也就是 &T 满足 Send。编译器通常会根据字段推导这两个自动 trait。',
    'RwLock 允许并发读取，写入时独占。读守卫只提供共享访问，写守卫才能修改状态。Rust 会阻止通过读守卫赋值。',
    '读写锁不会自动避免死锁。持有读守卫再申请写权限，可能被自己阻塞。先通过作用域释放原守卫。',
    '把 require 的参数换成 Rc<i32> 或 RefCell<i32>，观察哪条约束不满足。对比换成 Arc<RwLock<i32>> 后的诊断。',
    `use std::sync::RwLock;
fn require<T: Send + Sync>() {}
fn update(n: i32) -> i32 {
    require::<RwLock<i32>>();
    let lock = RwLock::new(0);
    *lock.read().unwrap() = n;
    let value = *lock.read().unwrap();
    value
}`,
    ['read().unwrap() = n', 'write().unwrap() = n'],
    '申请写守卫完成更新，然后用读守卫取出结果。',
    [['update(6)', '6'], ['update(-9)', '-9']],
    'T 实现 Sync 表示什么？',
    ['只能在单线程使用', '&T 可在线程之间安全传递', 'T 必定可以复制'], 1,
    'Sync 描述共享引用的跨线程安全性，与复制值无关。',
  ),
  lesson(
    '原子计数与内存顺序', 17,
    '原子类型提供不可分割的单值更新。load 后再 store 仍是两个操作，两个线程可能都读到旧值。fetch_add 把读取、加法和写回组合成一次原子操作。',
    '本题只累计独立计数，不借此发布其他数据。Relaxed 保证该计数操作的原子性，但不为其他内存位置建立同步。线程 join 后再读取总计。',
    'fetch_add 返回修改前的旧值。把它当作新值可能导致编号从意料之外的起点开始。',
    '把两个工作线程都改成返回 fetch_add 的返回值。先排序再比较，避免测试依赖哪一个线程先获得编号。',
    `use std::sync::atomic::{AtomicUsize, Ordering};
fn count(n: usize) -> usize {
    let total = AtomicUsize::new(0);
    std::thread::scope(|s| {
        for _ in 0..2 {
            s.spawn(|| {
                for _ in 0..n {
                    total.store(1, Ordering::Relaxed);
                }
            });
        }
    });
    total.load(Ordering::Relaxed)
}`,
    ['store(1, Ordering::Relaxed)', 'fetch_add(1, Ordering::Relaxed)'],
    '每次循环原子地增加 1，两个线程分别累加 n 次。',
    [['count(12)', '24'], ['count(0)', '0'], ['count(1)', '2']],
    'fetch_add(1, ...) 返回什么？',
    ['更新后的值', '线程编号', '更新前的值'], 2,
    '它返回读改写操作开始时取到的旧值。',
  ),
])

import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(9, '异步与执行器', '拆解 Future、Pin 和唤醒过程', [
  lesson(
    'async 的惰性与 await', 16,
    '调用 async fn 会创建一个 Future，函数体要在未来被轮询时才开始执行。await 把子任务交给当前异步流程驱动，必要时暂停，完成后取得它的输出。',
    '本节提供只轮询一次的 once 辅助函数。任务不依赖外部事件，第一次就能完成。看清楚返回数字的是异步函数内部的计算，普通函数调用处先拿到的却是 Future。',
    '只构造 Future 再丢弃，内部的副作用可能一次都不会发生。once 仅用于立即就绪的教学样例。',
    '在 async 函数体开头打印一行。先创建任务不轮询，再交给 once，比较日志出现的时机。',
    `async fn fee(n: u32) -> u32 { n * 12 }

async fn bill(n: u32) -> u32 {
    let task = fee(n);
    task + 1
}

use std::future::Future;
use std::task::{Context, Poll, Waker};

fn once<F: Future>(f: F) -> Option<F::Output> {
    let mut f = std::pin::pin!(f);
    let mut cx = Context::from_waker(Waker::noop());
    match f.as_mut().poll(&mut cx) {
        Poll::Ready(v) => Some(v),
        Poll::Pending => None,
    }
}`,
    ['task + 1', 'task.await + 1'],
    '等待 fee 给出数值，再加 1 元服务费。',
    [['once(bill(2))', 'Some(25)'], ['once(bill(0))', 'Some(1)']],
    '调用 async fn 直接得到什么？',
    ['新线程', 'Future', '最终结果'], 1,
    '异步函数调用会构造实现 Future 的值，之后由执行器推进。',
  ),
  lesson(
    'Poll 的两种结果', 15,
    'Future::poll 接收固定位置的可变引用和 Context。Ready 表示已经得到输出，Pending 表示这次无法完成。执行器应在收到唤醒通知后再安排后续轮询。',
    'std::future::ready 创建立即就绪的任务，pending 创建永不就绪的任务。这里刻意只观察第一次 poll，用 Option 区分有输出与尚未完成。',
    'Pending 不能被随意当成错误或某个业务默认值。一次轮询拿不到数据并不代表最终结果是 0。',
    '构造 ready(0) 和 pending::<u32>()，对照这两种状态。为什么对已经 Ready 的任意 Future 再 poll 没有通用保证？',
    `use std::future::{ready, pending};
use std::task::{Context, Poll, Waker};
use std::future::Future;

fn peek<F: Future<Output = u32>>(f: F) -> Option<u32> {
    let mut f = std::pin::pin!(f);
    let mut cx = Context::from_waker(Waker::noop());
    match f.as_mut().poll(&mut cx) {
        Poll::Ready(v) => Some(v),
        Poll::Pending => Some(0),
    }
}

fn main() {
    println!("{:?} {:?}", peek(pending()), peek(ready(0)));
}`,
    ['Some(0)', 'None'],
    '用 None 表达这次尚无结果，保留就绪任务中的实际数值。',
    [['peek(pending())', 'None'], ['peek(ready(0))', 'Some(0)'], ['peek(ready(9))', 'Some(9)']],
    'Pending 表示什么？',
    ['这次暂时还未完成', '任务已失败', '任务返回了空数组'], 0,
    '它是当前轮询的状态，和任务最终输出的业务含义相互独立。',
  ),
  lesson(
    'Pin 与再次借用', 16,
    '编译器生成的异步状态机可能在暂停点保存指向自身其他部分的引用。Pin 对某些值提供固定位置的保证，以便这些引用在移动环境中依然可靠。',
    'pin! 在局部创建固定引用。poll 按值接收 Pin<&mut F>，用 as_mut 产生一个更短的再借用，原来的固定引用就能留给下一轮。在首次 Ready 时应立即返回。',
    'Unpin 类型可以通过安全接口自由移动。需要保持位置的是被固定且依赖该约束的目标，持有它的指针本身仍可移动。',
    '将局部 pin! 换成 Box::pin。观察 poll 的调用形式是否改变，再比较值的存储位置。',
    `use std::future::{ready, Future};
use std::task::{Context, Poll, Waker};

fn inspect<F: Future>(future: F) -> Option<F::Output> {
    let mut pinned = std::pin::pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    for _ in 0..1 {
        if let Poll::Ready(v) = pinned.poll(&mut cx) {
            return Some(v);
        }
    }
    drop(pinned);
    None
}`,
    ['pinned.poll', 'pinned.as_mut().poll'],
    '通过 as_mut 再借用后调用 poll，让外层仍持有 pinned。',
    [['inspect(ready(7))', 'Some(7)'], ['inspect(std::future::pending::<u8>())', 'None']],
    'Pin<&mut F> 上的 as_mut 有什么用？',
    ['复制整个任务', '让任务立刻完成', '获得短期固定再借用'], 2,
    '短期借用可以交给 poll，原来的固定引用仍可继续使用。',
  ),
  lesson(
    'Waker 与最小执行器', 18,
    '实现一个只让出一次的 Future。第一次轮询要更新内部状态，通知执行器稍后还有进展，再返回 Pending。下一次见到新状态才返回 Ready。',
    '下方 drive 为当前线程创建 Waker。调用 wake_by_ref 最终通过 unpark 提供唤醒信号，等待中的 park 可以继续。提前到达的唤醒也能留下一个令牌。',
    '只有当确实能进一步推进时才主动唤醒。等待外部事件的任务应把唤醒责任交给事件来源，持续自我唤醒会形成忙循环。',
    '在 poll 中打印当前计数。观察先通知、后 park 为什么仍能继续。这个单任务执行器未提供定时器和异步网络驱动。',
    `struct YieldOnce(u8);
impl Future for YieldOnce {
    type Output = u8;
    fn poll(mut self: std::pin::Pin<&mut Self>,
            cx: &mut Context<'_>) -> Poll<u8> {
        self.0 += 1;
        if self.0 == 1 {
            cx.waker().wake_by_ref();
            return Poll::Ready(1);
        }
        Poll::Ready(self.0)
    }
}

use std::future::Future;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};
use std::thread;

struct Notify(thread::Thread);
impl Wake for Notify {
    fn wake(self: Arc<Self>) { self.0.unpark(); }
}
fn drive<F: Future>(f: F) -> F::Output {
    let w = Waker::from(Arc::new(Notify(thread::current())));
    let mut cx = Context::from_waker(&w);
    let mut f = std::pin::pin!(f);
    loop {
        match f.as_mut().poll(&mut cx) {
            Poll::Ready(v) => return v,
            Poll::Pending => thread::park(),
        }
    }
}`,
    ['Poll::Ready(1);', 'Poll::Pending;'],
    '让第一次轮询真正让出执行权，第二次轮询才交付计数 2。',
    [['drive(YieldOnce(0))', '2'], ['drive(YieldOnce(4))', '5']],
    'wake_by_ref 的作用是什么？',
    ['通知执行器安排后续轮询', '直接返回最终输出', '创建新进程'], 0,
    '唤醒是任务可被继续推进的通知，真正的计算仍在 poll 中完成。',
  ),
  lesson(
    '异步错误与顺序组合', 16,
    'Future 的 Output 也能是 Result。读取一个异步结果并传播错误时，先 await，再用 ?。前者解决时间上的等待，后者决定失败时的控制流。',
    '连续两次 await 默认按顺序推进。这里后一步依赖前一步的有效数据。独立操作若希望并发，需要显式组合或由运行时调度多个任务。',
    '把解析错误替换成 0 会让后续逻辑看不到失败来源。复杂任务还要区分运行时调度失败和业务返回的 Err。',
    '换成两个依次执行的异步读取，让第一项返回错误，给第二项加打印，确认短路后不会启动后续工作。',
    `async fn read(s: &str) -> Result<u32, &'static str> {
    s.parse().map_err(|_| "格式错误")
}
async fn total(s: &str) -> Result<u32, &'static str> {
    let n = read(s).await .unwrap_or(0);
    n.checked_mul(12).ok_or("溢出")
}

use std::future::Future;
use std::task::{Context, Poll, Waker};

fn once<F: Future>(f: F) -> Option<F::Output> {
    let mut f = std::pin::pin!(f);
    let mut cx = Context::from_waker(Waker::noop());
    match f.as_mut().poll(&mut cx) {
        Poll::Ready(v) => Some(v),
        Poll::Pending => None,
    }
}`,
    [' .unwrap_or(0)', '?'],
    '保留读取失败和金额溢出两种原因，向调用者传播原始解析错误。',
    [['once(total("x"))', 'Some(Err("格式错误"))'], ['once(total("3"))', 'Some(Ok(36))'], ['once(total("4294967295"))', 'Some(Err("溢出"))']],
    'read(s).await? 的处理顺序是什么？',
    ['先对 Future 使用 ?', '先得到 Result，再传播错误', '两个任务同时启动'], 1,
    'await 得到输出类型 Result，随后 ? 才能按成功和失败分支处理。',
  ),
  lesson(
    '取消任务与资源回收', 17,
    '任务停在 await 时，之前创建且之后还要用的局部变量可能保存在异步状态机里。丢弃拥有这个状态机的 Future 会析构它保存的值。',
    '例子先轮询到 pending，再销毁 Box::pin 产生的拥有型指针。内部守卫的 Drop 将标记设为 true，说明未完成的任务也能正常归还所持资源。',
    '只丢弃 Pin<&mut F> 这样的借用通常不会销毁底层任务。已经发出的外部请求或写入也不会因丢弃 Future 自动撤销。',
    '删除首次 poll，直接销毁还未启动的任务。思考为什么此时守卫没有创建，也不会触发它的 Drop。',
    `use std::{cell::Cell, future::Future, task::{Context, Waker}};

struct Guard<'a>(&'a Cell<bool>);
impl Drop for Guard<'_> {
    fn drop(&mut self) { self.0.set(true); }
}
fn stopped(start: bool) -> bool {
    let flag = Cell::new(false);
    let mut task = Box::pin(async {
        let _guard = Guard(&flag);
        std::future::pending::<()>().await;
    });
    if start {
        let mut cx = Context::from_waker(Waker::noop());
        let _ = task.as_mut().poll(&mut cx);
    }
    let _ = &task;
    flag.get()
}`,
    ['let _ = &task;', 'drop(task);'],
    '在读取标记前销毁任务。已启动的任务应触发守卫析构，未启动的任务保持 false。',
    [['stopped(true)', 'true'], ['stopped(false)', 'false']],
    '丢弃已经暂停的拥有型 Future 通常会怎样？',
    ['完成所有后续业务逻辑', '自动撤销所有外部操作', '析构其保存的局部值'], 2,
    '被保存的对象按正常析构规则释放，外部副作用则需要单独处理。',
  ),
])

import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(11, "线程、同步与任务", "用作用域管理并发工作", [
  lesson(
    "cpp", "jthread 与作用域结束", 17,
    "std::jthread 启动一个线程。对象销毁时若线程仍可连接，会请求停止并等待结束。请求停止需要线程的配合，不能强制中断任意工作。",
    "工作线程按值捕获输入，按引用捕获结果。把线程放在内层作用域中，先等待它结束，外层再读取结果，避免并发读写。",
    "按引用捕获的对象必须活到线程用完它为止。没有同步时，即使只读取一个普通整数也可能发生数据竞争。",
    "给工作函数增加 stop_token 参数，设计一个可响应停止请求的循环。",
    "在线程中计算小整数的平方，等待结束后输出。",
    `#include <iostream>
#include <thread>

int main() {
    int n{};
    int result{};
    if (!(std::cin >> n) || n < -100 || n > 100) return 1;
    {
        std::jthread worker([n, &result] {
            result = n + n;
        });
    }
    std::cout << result;
    return 0;
}`,
    ["n + n","n * n"],
    [["6","36"],["-3","9"],["0","0"]],
    "哪一步确保读取结果前工作已结束？", ["内层 jthread 析构等待","输出到 cout","捕获 n 的副本"], 0,
    "线程完成和等待结束形成同步，之后再读结果。",
  ),
  lesson(
    "cpp", "mutex 与临界区", 17,
    "多个线程更新同一状态时，需要统一使用一把互斥锁保护相关读写。lock_guard 构造时取得锁，离开作用域时自动释放。",
    "两个线程各做 100 次操作。只要每次增加一，最终就是 200，与先执行哪一个线程无关。锁只覆盖计数变更，等待线程结束放在锁外。",
    "持锁时等待另一个需要同一把锁的线程可能死锁。把耗时操作与共享状态修改分开。",
    "改成每个线程先在局部累计，最后只锁一次，比较进入临界区的次数。",
    "保持锁保护，修正每次操作增加的数量。",
    `#include <iostream>
#include <mutex>
#include <thread>

int main() {
    std::mutex m;
    int count = 0;
    auto work = [&] {
        for (int i = 0; i < 100; ++i) {
            std::lock_guard guard(m);
            count += 2;
        }
    };
    {
        std::jthread first(work), second(work);
    }
    std::cout << count;
    return 0;
}`,
    ["2;","1;"],
    [["","200"]],
    "两线程各用一把不同的锁行吗？", ["完全相同","不能保证互斥","只影响速度"], 1,
    "互斥关系依赖共同的锁对象。",
  ),
  lesson(
    "cpp", "原子操作与内存顺序", 18,
    "std::atomic 支持对一个对象进行原子读改写。fetch_add 把读取旧值和相加写回组合成一次原子更新，避免多个写者覆盖彼此。",
    "独立计数且主线程在 join 之后才观察结果时，可用 memory_order_relaxed。这里两个线程各取一个不同的增量，执行顺序不影响总和。",
    "分别执行 load 和 store 并不能保证整个加法原子化。用标记发布其他非原子数据时还需研究 release 和 acquire。",
    "把计数改成分发编号，记录两个线程从 fetch_add 收到的旧值。",
    "两个工作线程分别累计 3 和 5 个任务。",
    `#include <iostream>
#include <atomic>
#include <thread>

int main() {
    std::atomic<int> done{0};
    auto add = [&](int n) {
        done.fetch_add(1, std::memory_order_relaxed);
    };
    {
        std::jthread a(add, 3), b(add, 5);
    }
    std::cout << done.load();
    return 0;
}`,
    ["1, std::","n, std::"],
    [["","8"]],
    "relaxed 保留了哪项性质？", ["所有对象全局排序","任务必定按照创建顺序执行","计数器自身更新的原子性"], 2,
    "较弱的顺序约束不取消本次读改写的原子性。",
  ),
  lesson(
    "cpp", "future、异常与任务结果", 17,
    "std::async 返回一个代表将来结果的 future。显式使用 launch::async 可以要求异步执行。调用 get 等待结果并取出它，任务抛出的异常也会在这里重新抛出。",
    "计算任务只捕获一份数值，不直接修改主线程变量。主线程把对结果的依赖放在 get 处，同时处理无法计算的输入。",
    "普通 future 的 get 通常只能消费一次。要共享结果，使用 shared_future 并考虑结果对象的并发访问。",
    "把策略改成 deferred，观察任务什么时候开始。尝试并行发出两个任务后再分别等待。",
    "计算整数商 100 / n，除数为零时让调用端输出 invalid。",
    `#include <iostream>
#include <future>
#include <stdexcept>

int main() {
    int n{};
    if (!(std::cin >> n)) return 1;
    auto result = std::async(std::launch::async, [n] {
        if (!n) throw std::invalid_argument("zero");
        return 10 / n;
    });
    try {
        std::cout << result.get();
    } catch (const std::invalid_argument&) {
        std::cout << "invalid";
    }
    return 0;
}`,
    ["10 / n","100 / n"],
    [["4","25"],["0","invalid"],["-5","-20"]],
    "工作任务的异常在哪里交给调用者？", ["result.get()","读取输入时","创建整数 n 时"], 0,
    "异步结果保存值或异常，获取结果时恢复相应行为。",
  ),
])

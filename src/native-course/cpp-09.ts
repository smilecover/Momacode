import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(9, "智能指针与所有权", "区分独占、共享与弱引用", [
  lesson(
    "cpp", "unique_ptr 与工厂函数", 15,
    "对象确实需要动态生存期时，可以用 make_unique 一次完成创建和所有权包装。unique_ptr 禁止复制，可以通过移动显式交接资源。",
    "将所有权交给第二个指针后，原 unique_ptr 为空。get() 则只观察地址，不改变所有者。自动析构确保目标只被释放一次。",
    "禁止把 get() 得到的裸指针再次包装成另一个独占所有者。",
    "用接受 unique_ptr<int> 的函数接管对象，观察调用时为何必须显式移动。",
    "把原对象交给 b，让 a 变为空且 b 中仍为 42。",
    `#include <iostream>
#include <memory>
#include <utility>

int main() {
    auto a = std::make_unique<int>(42);
    auto b = std::make_unique<int>(*a);
    std::cout << (a == nullptr) << ' ' << *b;
    return 0;
}`,
    ["std::make_unique<int>(*a)","std::move(a)"],
    [["","1 42"]],
    "get() 交接所有权吗？", ["会清空原指针","会增加共享计数","不会"], 2,
    "get 提供观察用地址，原持有者仍负责释放。",
  ),
  lesson(
    "cpp", "shared_ptr 和控制块", 16,
    "多个持有者确实需要共同决定对象寿命时，使用 shared_ptr。复制共享指针会共享控制块，最后一个强引用释放时对象被销毁。",
    "若每次都用 make_shared 创建相同数值的对象，它们各有独立控制块。对副本写入能否从原对象观察到，可以区分共享和独立复制。",
    "控制块的计数管理不能替代对共享数据本身的加锁。多线程下不要把 use_count 当作独占访问证明。",
    "在内层块复制 p，离开块后再次查看计数，解释引用数的变化。",
    "让 q 共享 p 的对象，通过 q 改成 8 后打印 p 的值和强引用数。",
    `#include <iostream>
#include <memory>

int main() {
    auto p = std::make_shared<int>(3);
    auto q = std::make_shared<int>(*p);
    *q = 8;
    std::cout << *p << ' ' << p.use_count();
    return 0;
}`,
    ["std::make_shared<int>(*p)","p"],
    [["","8 2"]],
    "两个独立 make_shared 调用会因值相等而共享控制块吗？", ["不会","一定会","只有整数会"], 0,
    "对象身份和数值相等是两个概念。",
  ),
  lesson(
    "cpp", "weak_ptr 与环形关系", 16,
    "如果父节点拥有子节点而子节点又强持有父节点，外部引用释放后仍可能互相保持存活。弱引用允许反向观察但不延长目标寿命。",
    "调用 lock 一次取得可选的强引用，在该引用存活期间访问对象。原对象已释放时，lock 返回空 shared_ptr。",
    "不要在 expired 判断后假设下一次访问一定有效，两个动作之间目标可能消失。",
    "增加一份额外强引用，观察 reset 后的结果如何变化，再释放那份引用。",
    "放弃最后一份强引用后，通过弱引用观察目标是否存活。",
    `#include <iostream>
#include <memory>

int main() {
    auto owner = std::make_shared<int>(7);
    std::weak_ptr<int> watch = owner;
    watch = owner;
    if (auto p = watch.lock()) std::cout << *p;
    else std::cout << "expired";
    return 0;
}`,
    ["  watch = owner;","  owner.reset();"],
    [["","expired"]],
    "lock 成功返回什么？", ["原始整数值","临时的强引用","新的独立副本"], 1,
    "返回的 shared_ptr 在访问期间维持对象寿命。",
  ),
  lesson(
    "cpp", "自定义删除器与资源配对", 17,
    "C 接口可能要求特定的清理函数。用自定义删除器可以让 unique_ptr 也管理这类句柄，使异常路径与正常路径都执行同一项清理。",
    "这里用 malloc 获取一个字节，由删除器调用 free。嵌套作用域决定释放发生的顺序，先调用 reset 可以提前交还资源。",
    "malloc 与 free 配对，new 与 delete 配对。不要混用。删除器还应避免抛异常。",
    "用函数指针删除器封装 FILE 和 fclose，思考需要检查关闭失败时怎样显式处理。",
    "提前释放资源，让输出顺序为先 F 后 E。",
    `#include <iostream>
#include <memory>
#include <cstdlib>

struct Release {
    void operator()(void* p) const noexcept {
        std::free(p);
        std::cout << 'F';
    }
};

int main() {
    std::unique_ptr<void, Release> p{std::malloc(1)};
    if (!p) return 1;
    (void)p.get();
    std::cout << 'E';
    return 0;
}`,
    ["(void)p.get();","p.reset();"],
    [["","FE"]],
    "reset 释放非空资源时调用什么？", ["绑定的删除器","固定调用 delete[]","不执行清理"], 0,
    "资源的具体释放方式由智能指针的删除器类型决定。",
  ),
])

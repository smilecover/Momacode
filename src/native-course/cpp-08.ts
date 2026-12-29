import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(8, "模板与编译期约束", "掌握推导、概念和完美转发", [
  lesson(
    "cpp", "函数模板与参数推导", 15,
    "用 template<class T> 引入类型参数，就能为支持同一种操作的多个类型复用一份逻辑。编译器通过实参推导 T，在需要时实例化具体函数。",
    "调用 larger(3, 7) 推导出 int，传两个浮点数则产生 double 版本。返回 T 得到独立的值，避免返回实参临时对象的引用。",
    "同一个 T 若从两个实参推导出不同类型，通常无法直接匹配。可以显式指定类型或统一输入。",
    "尝试 larger(2, 3.5)，再用 larger<double> 比较编译结果。",
    "让模板对整数和浮点数都返回较大值。",
    `#include <iostream>

template<class T>
T larger(T a, T b) {
    return a < b ? a : b;
}

int main() {
    std::cout << larger(3, 7) << ' '
              << larger(2.5, 1.5);
    return 0;
}`,
    ["< b","> b"],
    [["","7 2.5"]],
    "两次成功调用一定使用相同的 T 吗？", ["不一定","一定","只有浮点调用是模板"], 0,
    "每次调用独立推导，两个版本可共享源代码。",
  ),
  lesson(
    "cpp", "类模板、CTAD 与 constexpr", 17,
    "类模板把类型参数放进对象定义，构造时可通过 CTAD 根据参数推导模板实参。constexpr 函数允许在满足条件时参与编译期计算。",
    "Box{6} 推导为 Box<int>。width 的参数是编译期已知的常量，可以作为数组长度。static_assert 在编译阶段验证不变量。",
    "constexpr 函数也能以运行时参数调用。若要求一定在编译期求值，可研究 consteval。",
    "把 Box{6} 改成 Box{6.5}，用 decltype 和 std::is_same_v 检验推导结果。",
    "让固定宽度容器按两倍容量创建，再打印包装值与容量。",
    `#include <iostream>
#include <array>

template<class T>
struct Box {
    T value;
    constexpr explicit Box(T x) : value(x) {}
};
constexpr int width(int n) {
    return n + 2;
}

int main() {
    constexpr Box b{6};
    static_assert(b.value > 0);
    std::array<int, width(3)> slots{};
    std::cout << b.value << ' ' << slots.size();
    return 0;
}`,
    ["+ 2","* 2"],
    [["","6 6"]],
    "这里为什么能用 width(3) 指定数组长度？", ["数组会动态扩容","它可作为常量表达式求值","用了 auto"], 1,
    "参数、函数体及其调用都符合常量表达式要求。",
  ),
  lesson(
    "cpp", "Concepts 与 requires", 16,
    "概念可以描述模板参数需要满足的条件。std::integral 限制为整数类型，std::signed_integral 进一步要求有符号。约束会参与候选函数的选择。",
    "requires 后的条件不满足时，这个重载不会被选中。这里用一个 requires 表达式检测 int 与 unsigned 是否都能传入，不必真的执行函数。",
    "概念可以检查类型和表达式是否成立，不能仅凭语法保证比较器一定满足严格弱序。",
    "将约束换成 floating_point，增加 double 的检测，观察三种类型对应的结果。",
    "只允许有符号整数，按顺序打印 int 和 unsigned 是否可用。",
    `#include <iostream>
#include <concepts>

template<class T>
requires std::integral<T>
T negate(T n) { return -n; }

template<class T>
concept Accepted = requires(T x) { negate(x); };

int main() {
    std::cout << Accepted<int> << ' ' << Accepted<unsigned>;
    return 0;
}`,
    ["integral<T>","signed_integral<T>"],
    [["","1 0"]],
    "模板约束主要在哪个阶段检查？", ["进程退出时","首次读到输入时","编译阶段"], 2,
    "模板候选选择需要在编译期确定约束是否满足。",
  ),
  lesson(
    "cpp", "转发引用与引用折叠", 18,
    "模板推导语境中的 T&& 可以是转发引用。传入 int 左值时 T 推导为 int&，折叠后形参仍是左值引用。传临时量时 T 推导为 int。",
    "形参 x 一旦有名字，单独使用它就是左值表达式。std::forward<T>(x) 根据推导的 T 恢复调用者原来的值类别。",
    "无条件 std::move 会把左值也当成可移动对象。不要在同一条路径反复转发一个可能已被消费的值。",
    "分别换成直接传 x 和 std::move(x)，记录两次调用各自命中的重载。",
    "让包装函数保留左值和临时值的重载选择。",
    `#include <iostream>
#include <utility>

void use(int&) { std::cout << 'L'; }
void use(int&&) { std::cout << 'R'; }

template<class T>
void relay(T&& x) {
    use(x);
}

int main() {
    int a = 1;
    relay(a);
    relay(2);
    return 0;
}`,
    ["x);","std::forward<T>(x));"],
    [["","LR"]],
    "具名形参 x 单独作为表达式属于哪类？", ["左值","纯右值","永远是将亡值"], 0,
    "即使声明类型为右值引用，具名变量表达式也有可识别的对象身份。",
  ),
])

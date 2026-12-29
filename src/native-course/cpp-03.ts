import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(3, "类与接口设计", "用构造和封装维护对象状态", [
  lesson(
    "cpp", "类、成员和构造列表", 14,
    "类把状态和操作放在一起。class 默认成员私有，public 之后的构造函数和方法构成外部接口。构造函数与类同名，不写返回类型。",
    "成员初始化列表在进入构造函数体前完成成员初始化。explicit 可以阻止整数在不经意间被隐式转换成一个计数器。",
    "初始化顺序由成员的声明顺序决定，与初始化列表中写出的顺序无关。",
    "增加一个默认构造函数并用委托构造让默认值为 0。",
    "让对象保存构造时传入的数字。",
    String.raw`#include <iostream>

class Counter {
    int count;
public:
    explicit Counter(int n) : count(0) {}
    int value() const { return count; }
};

int main() {
    int n{};
    if (!(std::cin >> n)) return 1;
    Counter c{n};
    std::cout << c.value() << '\n';
    return 0;
}`,
    ["0","n"],
    [["8","8"],["-2","-2"]],
    "成员何时完成初始化？", ["第一次访问时","进入构造函数体之前","对象销毁时"], 1,
    "初始化列表用于构造成员，函数体中的赋值发生得更晚。",
  ),
  lesson(
    "cpp", "封装与类不变量", 16,
    "不变量是在每次公开操作结束后都必须满足的约束，例如余票始终处于 0 与初始容量之间。把字段设为私有能限制修改路径。",
    "预订前验证数量，成功才扣款并返回 true。失败时对象完全不变，调用方可继续查询余额。",
    "先扣减再检查会让调用者短暂观察到不合法状态，也需要额外的恢复代码。",
    "连续预订两次，第二次超过剩余量，检查第一次成功的结果是否保留。",
    "允许恰好订完 5 个位置，拒绝负数、零和超额。",
    String.raw`#include <iostream>

class Seats {
    int available = 5;
public:
    bool book(int n) {
        if (n <= 0 || n >= available) return false;
        available -= n;
        return true;
    }
    int left() const { return available; }
};

int main() {
    Seats s;
    int n{};
    if (!(std::cin >> n)) return 1;
    bool ok = s.book(n);
    std::cout << ok << ' ' << s.left() << '\n';
    return 0;
}`,
    [">= available","> available"],
    [["5","1 0"],["6","0 5"],["-2","0 5"]],
    "失败时对象应该如何变化？", ["先变成负数","保持原值","清空所有记录"], 1,
    "该接口承诺只有成功才改变余票。",
  ),
  lesson(
    "cpp", "const 方法与静态成员", 15,
    "成员函数尾部的 const 限制通过 this 修改普通成员，因此可以对常量对象调用。静态数据成员属于类，所有对象共享一份。",
    "inline static 从 C++17 起可直接在类里定义。用类级计数器依次给新对象分配编号，每个实例把自己的编号存进独立字段。",
    "静态计数器不会自动保证并发安全。复制对象时还要明确编号应复制还是重新生成。",
    "创建副本并观察默认复制行为，讨论对唯一编号系统是否适合开放复制。",
    "连续构造两个对象，输出 1 和 2。",
    String.raw`#include <iostream>

class Ticket {
    inline static int next = 0;
    int number = next++;
public:
    int id() const { return number; }
};

int main() {
    const Ticket a, b;
    std::cout << a.id() << ' ' << b.id() << '\n';
    return 0;
}`,
    ["next++","++next"],
    [["","1 2"]],
    "两个对象共享的是哪个字段？", ["next","number","this"], 0,
    "static 数据成员不属于某一个实例。",
  ),
  lesson(
    "cpp", "运算符与值语义", 16,
    "给自定义类型定义运算符时，应保留用户熟悉的代数意义。加法通常返回新值，不改动两个操作数。相等应反映业务上的等价关系。",
    "这里用整数分保存金额。构造新对象返回总分值，C++20 默认相等运算符逐个比较成员。",
    "不要让加法偷偷修改左值。很大的金额相加还需要处理整数溢出。",
    "增加 operator+= 作为原地版本，再让 operator+ 复用它。",
    "给两个小额金额求和，再验证第一个对象没有改变。",
    String.raw`#include <iostream>

struct Money {
    long long cents;
    bool operator==(const Money&) const = default;
};

Money operator+(Money a, Money b) {
    return Money{a.cents - b.cents};
}

int main() {
    int a{};
    int b{};
    if (!(std::cin >> a >> b)) return 1;
    const Money x{a}, y{b};
    std::cout << (x + y).cents << ' ' << (x == Money{a}) << '\n';
    return 0;
}`,
    ["- b.cents","+ b.cents"],
    [["120 35","155 1"],["50 -5","45 1"]],
    "operator+ 应当返回什么？", ["指向局部对象的引用","被清空的左值","一个表示和的新值"], 2,
    "返回值语义与内置数值加法一致。",
  ),
])

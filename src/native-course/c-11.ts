import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(11, "模块、测试与调试", "掌握预处理、链接和诊断工具", [
  lesson(
    "c", "预处理宏与求值次数", 15,
    "宏在预处理阶段替换符号。参数由表达式构成时必须考虑运算符优先级，通常给形参和整个表达式分别加括号。",
    "SQUARE(2 + 1) 展开成 2 + 1 * 2 + 1 会得到 5。加括号后按预期得到 9，但参数仍会展开两次。",
    "不要把 i++ 之类有副作用的表达式交给多次求值的宏。优先考虑 static inline 函数。",
    "用 clang -E main.c 查看展开结果，再用内联函数实现相同计算。",
    "修正平方宏，使它能接收包含加法的表达式。输入限制在 0 到 100。",
    String.raw`#include <stdio.h>

#define SQUARE(x) x * x

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100) return 1;
    printf("%d\n", SQUARE(n + 1));
    return 0;
}`,
    ["x * x","((x) * (x))"],
    [["2","9"],["3","16"]],
    "给宏添加括号能解决哪类问题？", ["自动保证单次求值","优先级错误","自动防止溢出"], 1,
    "括号限定分组，预处理器仍会多次替换重复的参数。",
  ),
  lesson(
    "c", "头文件与链接属性", 15,
    "头文件放公开声明，用 include guard 防止在同一翻译单元被重复展开。一个 .c 文件连同它包含的内容构成一个翻译单元。",
    "这里将头文件和实现顺次写在一个文件里。公开函数调用仅限于本文件的 static 辅助函数。拆开后可用 clang main.c price.c -o app 同时编译链接。",
    "头文件保护不能阻止不同翻译单元各自定义同一个外部函数。普通外部定义应只放在一个源文件里。",
    "把声明移到 price.h，把两个函数定义放进 price.c。试试从 main.c 调用本应私有的函数。",
    "让公开入口实际调用内部折扣函数，10 元商品打八折。",
    String.raw`#include <stdio.h>

#ifndef PRICE_H
#define PRICE_H
int price(int amount);
#endif

static int discount(int amount) {
    return amount * 8 / 10;
}

int price(int amount) {
    return amount;
}

int main(void) {
    printf("%d\n", price(10));
    return 0;
}`,
    ["amount;","discount(amount);"],
    [["","8"]],
    "文件作用域的 static 函数具有什么链接属性？", ["外部链接","所有调用都自动展开","内部链接"], 2,
    "函数名只在本翻译单元内链接，适合隐藏实现细节。",
  ),
  lesson(
    "c", "断言、边界测试与检测工具", 17,
    "assert 适合验证内部约束。用户输入不可信，应该用常规分支处理。定义 NDEBUG 后断言中的表达式可能完全不执行。",
    "查找下标先验证非负，再转换成 size_t 比较。测试集合选择下界之前、下界、上界前一位、上界，能捕捉典型的差一错误。",
    "不要在断言里完成读取或修改。调试时可用 -g 设置断点，在支持的工具链上用 -fsanitize=address 检查内存访问。",
    "对比打开和关闭 NDEBUG 的版本，确认两个版本输入输出相同。",
    "为长度为 3 的数组验证下标，仅合法时输出 ok。",
    `#include <stdio.h>
#include <assert.h>

int valid(int i, size_t count) {
    assert(count > 0);
    return i >= 0 && (size_t)i <= count;
}

int main(void) {
    int i;
    if (scanf("%d", &i) != 1) return 1;
    puts(valid(i, 3) ? "ok" : "bad");
    return 0;
}`,
    ["<= count","< count"],
    [["-1","bad"],["0","ok"],["2","ok"],["3","bad"]],
    "为什么不用 assert 单独验证外部数据？", ["断言不能判断整数","断言会自动改写参数","发布配置可能禁用它"], 2,
    "输入检查属于程序正常行为，必须在所有构建模式下生效。",
  ),
  lesson(
    "c", "原子操作与共享计数", 18,
    "普通的读、加一、写回是多个步骤。多个线程无同步地更新同一个普通对象可能形成数据竞争。C11 引入 stdatomic.h，为共享计数提供原子读改写。",
    "atomic_fetch_add 返回更新前的值。连续取三个编号时，如果初值是零，旧值依次为 0、1、2。示例单线程运行，方便观察这个约定。",
    "volatile 不能提供线程间同步。独立计数可用 relaxed，发布其他共享数据还需额外的同步设计。",
    "用 atomic_load 读取最终值，与最后一次 fetch_add 的返回值对照。",
    "从 1 开始分配三个连续编号。",
    String.raw`#include <stdio.h>
#include <stdatomic.h>

int main(void) {
    atomic_int counter = 0;
    for (int i = 0; i < 3; ++i) {
        int id = atomic_fetch_add_explicit(&counter, 1, memory_order_relaxed);
        printf("%d\n", id);
    }
    return 0;
}`,
    ["id);","id + 1);"],
    [["","1\n2\n3"]],
    "一次 fetch_add 的返回值是哪一个？", ["修改后的值","修改前的值","变量的地址"], 1,
    "编号从一开始时，要在旧的计数上加一。",
  ),
])

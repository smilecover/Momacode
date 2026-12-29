import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(3, "函数与作用域", "拆分逻辑，跟踪调用与返回", [
  lesson(
    "c", "声明、定义与返回值", 13,
    "函数声明告诉编译器参数和返回值的类型。函数定义还提供函数体。把声明放在调用前，可以把实现留在文件末尾。",
    "摄氏度转换先乘 1.8 再加 32。把计算移入函数，调用者只需负责读取与显示。参数名仅在对应作用域中使用。",
    "double 的 scanf 格式是 %lf，printf 打印 double 使用 %f。",
    "把声明和定义分到 .h 与 .c 文件中。编译时只链接调用端，观察缺少定义时的错误。",
    "修正温度换算，使冰点为 32 华氏度。",
    String.raw`#include <stdio.h>

double fahrenheit(double c);

double fahrenheit(double c) {
    return c * 1.8 + 30;
}

int main(void) {
    double c;
    if (scanf("%lf", &c) != 1) return 1;
    printf("%.1f\n", fahrenheit(c));
    return 0;
}`,
    ["+ 30","+ 32"],
    [["0","32.0"],["100","212.0"],["-40","-40.0"]],
    "只有声明且缺少被调用函数的实现通常在哪一步报错？", ["预处理","链接","程序退出"], 1,
    "调用可通过类型检查，链接器还需要找到相应定义。",
  ),
  lesson(
    "c", "值传递与局部副本", 13,
    "函数得到实参值的一份副本。给形参重新赋值只改动副本，不会自动修改调用者的变量。",
    "输入 7 时，twice 内的 x 变成 14，main 里的 n 仍是 7。用赋值接收返回结果，数据才沿返回方向传回。",
    "函数名即使叫 update，也不会改变传值规则。",
    "只调用 twice(n) 而丢弃结果，再分别打印调用前后的 n。",
    "输入绝对值小于 1000 的整数，接收加倍后的结果。",
    String.raw`#include <stdio.h>

int twice(int x) {
    x *= 2;
    return x;
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 1;
    twice(n);
    printf("%d\n", n);
    return 0;
}`,
    ["twice(n);","n = twice(n);"],
    [["7","14"],["-3","-6"],["0","0"]],
    "改变形参 x 会自动改变 n 吗？", ["会","仅正数会","不会"], 2,
    "两个变量分别拥有自己的存储空间。",
  ),
  lesson(
    "c", "static 与存储期", 14,
    "作用域决定名称在哪里可见，存储期决定对象存在多久。普通局部变量通常在每次进入块时重新初始化，静态局部变量在程序运行期间一直存在。",
    "发号器中的计数器从 0 开始，第一次调用返回 1，第二次应在之前的值上递增到 2。每次本机测试都重新启动程序。",
    "static 局部变量仍只在函数内可见，多次调用却共享状态。",
    "尝试增加另一台发号器。想想怎样用结构体显式保存两套独立状态。",
    "连续调用三次，输出递增序号。",
    String.raw`#include <stdio.h>

int next_id(void) {
    int count = 0;
    return ++count;
}

int main(void) {
    for (int i = 0; i < 3; ++i)
        printf("%d\n", next_id());
    return 0;
}`,
    ["int count = 0;","static int count = 0;"],
    [["","1\n2\n3"]],
    "局部 static 的哪项特性发生变化？", ["可见范围扩展到全局","存储期","类型自动变为常量"], 1,
    "静态对象跨调用保留数值，名称仍限于函数块。",
  ),
  lesson(
    "c", "递归调用与基线", 16,
    "把正整数拆成末位和剩余位。n % 10 取出末位，n / 10 去掉末位。递归每次少一位，到个位数直接返回。",
    "跟踪 305 的返回过程。先求 30 的各位和，再求 3 的各位和，逐层返回 3、3、8。每层调用有自己的 n。",
    "没有终止条件或参数不缩小会耗尽调用栈。",
    "写一个 while 版本，对比两个版本额外占用的存储空间。",
    "求无符号整数的十进制各位和，包含 0。",
    String.raw`#include <stdio.h>

unsigned digits(unsigned n) {
    if (n < 10) return 0;
    return n % 10 + digits(n / 10);
}

int main(void) {
    unsigned n;
    if (scanf("%u", &n) != 1) return 1;
    printf("%u\n", digits(n));
    return 0;
}`,
    ["0;","n;"],
    [["305","8"],["0","0"],["99","18"]],
    "递归到 n 为 7 时应该返回什么？", ["0","10","7"], 2,
    "最后一位本身也需要加入总和。",
  ),
])

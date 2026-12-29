import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(5, "指针与间接访问", "追踪地址、别名与有效期", [
  lesson(
    "c", "取地址、解引用与交换", 15,
    "&x 取得 x 的地址，int *p 存储指向整数的指针，*p 访问对应对象。指针参数本身仍按值传递，但它指向调用者的原变量。",
    "交换 2 和 9 时要先保留 2。把 9 写入第一个地址后，读回第一个地址已经得到 9，此时要从备份中取回旧值。",
    "解引用前要保证指针指向仍然存活且类型匹配的对象。",
    "传入同一个变量的地址两次，逐句推演两个名字指向同一对象时的结果。",
    "交换两个整数的值，保留临时变量。",
    String.raw`#include <stdio.h>

void swap(int *p, int *q) {
    int old = *p;
    *p = *q;
    *q = *p;
}

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2) return 1;
    swap(&a, &b);
    printf("%d %d\n", a, b);
    return 0;
}`,
    ["q = *p;","q = old;"],
    [["2 9","9 2"],["3 3","3 3"],["-1 0","0 -1"]],
    "执行 *p = 4 修改谁？", ["指针的地址值","形参的类型","p 指向的整数"], 2,
    "解引用表达式代表被指向的对象。",
  ),
  lesson(
    "c", "指针算术与尾后位置", 15,
    "指针加一移动到下一个同类型元素，实际跨越的字节数由元素大小决定。遍历范围可以用起点和尾后指针表示。",
    "当 n 为 3 时，end 指向下标 3 的位置。若 n 为数组总长，end 可以用于比较，但不能解引用。",
    "指针的加减操作要留在同一数组及其尾后范围内，不能先越界再移回来。",
    "把循环改为下标版本，对照 a[i] 与 *(a + i) 的结果。",
    "输入 0 到 4，累加前 n 个价格。",
    String.raw`#include <stdio.h>

int main(void) {
    int a[] = {3, 5, 7, 9}, n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 4) return 1;
    const int *end = a + n;
    int sum = 0;
    for (const int *p = a; p != end; ++p)
        sum += *a;
    printf("%d\n", sum);
    return 0;
}`,
    ["*a;","*p;"],
    [["0","0"],["2","8"],["4","24"]],
    "尾后位置允许哪种操作？", ["与同一数组中的指针比较","读出最后一项","写入新元素"], 0,
    "它标记遍历终点，不代表可访问的元素。",
  ),
  lesson(
    "c", "只读视图、空指针与生存期", 15,
    "const int *p 允许更换指向，不能经由 p 写入整数。int *const p 则固定指针本身。返回指针可以同时表达找到的位置和未找到的状态。",
    "查找函数返回调用者数组内的地址，数组仍在 main 内存活。若返回函数里临时局部变量的地址，退出函数后它就失效了。",
    "NULL 表示没有对象。先判空，再尝试读取。",
    "将查找条件变成大于等于，比较等值输入在两种规则中的含义。",
    "查找与输入完全相等的元素，未找到输出 none。",
    String.raw`#include <stdio.h>

const int *find(const int *a, size_t n, int x) {
    for (size_t i = 0; i < n; ++i)
        if (a[i] >= x) return &a[i];
    return NULL;
}

int main(void) {
    int a[] = {2, 6, 9}, x;
    if (scanf("%d", &x) != 1) return 1;
    const int *p = find(a, 3, x);
    if (p) printf("%d\n", *p);
    else puts("none");
    return 0;
}`,
    [">= x","== x"],
    [["2","2"],["5","none"],["10","none"]],
    "返回数组中的地址后，谁必须继续存活？", ["局部循环变量","函数形参 n","原数组"], 2,
    "指针不会延长数组的生存期。",
  ),
  lesson(
    "c", "二级指针与移动游标", 17,
    "若要改变调用者持有的指针，应传入那个指针变量的地址。const char **cursor 指向一个指向只读字符的指针。",
    "*cursor 是外层程序的读取位置，**cursor 是当前字符。对 (*cursor)++ 加括号可以让移动发生在字符指针上。",
    "*cursor++ 会先对外层指针做后缀递增。理解声明时从变量名向外逐层读。",
    "用返回新指针的函数重写，比较两个接口如何表达游标变化。",
    "跳过所有前导空格，保留后续内容。",
    `#include <stdio.h>

void skip(const char **cursor) {
    if (**cursor == ' ') (*cursor)++;
}

int main(void) {
    char line[64] = {0};
    if (!fgets(line, sizeof line, stdin)) return 0;
    const char *p = line;
    skip(&p);
    fputs(p, stdout);
    return 0;
}`,
    ["if (**cursor","while (**cursor"],
    [["   abc def","abc def"],["a","a"],["   ",""]],
    "想读取当前字符要解引用几次？", ["一次","两次","零次"], 1,
    "第一次找到字符指针，第二次取得它指向的字符。",
  ),
])

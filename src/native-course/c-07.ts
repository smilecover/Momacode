import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(7, "结构体与数据布局", "把相关字段组织成可靠的记录", [
  lesson(
    "c", "结构体、typedef 与字段", 14,
    "struct 把不同类型的字段放到一个对象里。typedef 给类型取别名。结构体变量通过点号访问成员，整个结构体可以按值复制。",
    "这里用指定初始化器明确字段含义。借出数量与库存是不同的量，剩余数需要从总数里扣掉已借出的部分。",
    "复制结构体会复制其中的指针值，所指向的数据仍可能共享。",
    "给结构体增加一个书名数组，复制记录再修改书名，观察原数组。",
    "输入库存和借出数，两者均在 0 到 100 内，输出剩余。",
    String.raw`#include <stdio.h>

typedef struct {
    int total;
    int out;
} Book;

int main(void) {
    Book book = {.total = 0, .out = 0};
    if (scanf("%d%d", &book.total, &book.out) != 2) return 1;
    printf("%d\n", book.total);
    return 0;
}`,
    ["book.total);","book.total - book.out);"],
    [["8 2","6"],["5 5","0"]],
    "book.out 是什么？", ["结构体地址","该记录的借出字段","类型别名"], 1,
    "点号左侧是结构体对象，右侧是成员名。",
  ),
  lesson(
    "c", "指向结构体的指针", 14,
    "传结构体指针可修改调用者的状态。p->count 等价于 (*p).count。点号的优先级比一元解引用高，因此括号有意义。",
    "把允许取走的数量限制在现有库存之内。操作失败时保持原始对象不变，调用方可以安全重试。",
    "把对象按值传入函数会修改副本。用 const 修饰只读接口，明确谁有权写入。",
    "额外返回一个成功标记，区分取走 0 本和库存不足。",
    "从 8 本中借出指定数量，超额或负数则保持不变。",
    String.raw`#include <stdio.h>

struct Stock { int count; };

void take(struct Stock *s, int n) {
    if (n >= 0 && n < s->count)
        s->count -= n;
}

int main(void) {
    struct Stock s = {8};
    int n;
    if (scanf("%d", &n) != 1) return 1;
    take(&s, n);
    printf("%d\n", s.count);
    return 0;
}`,
    ["< s->count","<= s->count"],
    [["8","0"],["10","8"],["-1","8"]],
    "s->count 等价于什么？", ["*s.count","&s.count","(*s).count"], 2,
    "箭头组合了通过指针取对象和访问字段两个步骤。",
  ),
  lesson(
    "c", "枚举、联合体与类型标签", 16,
    "enum 给状态取名。union 的成员共用存储，适合某一时刻只需要一种数据表示的场景。另设标签记录最近写入的是哪个成员。",
    "这里传感器读数有整数和小数两种。先确认标签，再用对应的格式访问活跃成员。修改读数时必须同步更新标签。",
    "只更换标签不会转换成员的值。不同表示之间应明确计算并重新写入。",
    "增加第三个状态表示无数据，保证该分支不访问联合体成员。",
    "输入 i 或 f，整数照常输出，小数保留一位。",
    String.raw`#include <stdio.h>

enum Kind { INTEGER, REAL };
union Value { int i; double f; };

int main(void) {
    char kind;
    if (scanf(" %c", &kind) != 1) return 1;
    union Value v;
    enum Kind tag;
    if (kind == 'i') { tag = INTEGER; v.i = 7; }
    else { tag = REAL; v.f = 2.5; }
    if (tag == INTEGER) printf("%d\n", v.i);
    else printf("%.0f\n", v.f);
    return 0;
}`,
    ["%.0f","%.1f"],
    [["i","7"],["f","2.5"]],
    "标签在这个设计中记录什么？", ["分配的字节数","当前应读取的成员","指针宽度"], 1,
    "联合体自身不记录哪种业务类型有效，标签补足这层信息。",
  ),
  lesson(
    "c", "对齐、填充与相等性", 16,
    "为了让成员地址满足对齐要求，编译器可以在字段之间和末尾加入填充。offsetof 给出字段相对起点的字节偏移，sizeof 包括填充。",
    "判断两本书是否相同，应明确参与比较的字段。这里编号和版本共同决定身份。逐字节比较会把无业务意义的填充也算进去。",
    "跨平台保存结构体时要规定各字段宽度与字节顺序，避免直接转储内存。",
    "引入 stddef.h，打印 offsetof(Book, id) 以及 sizeof(Book)，交换字段顺序后再测。",
    "比较两条记录的编号与版次，只有都相同才输出 same。",
    `#include <stdio.h>

typedef struct { char edition; int id; } Book;

int main(void) {
    Book a = {'A', 10}, b;
    if (scanf(" %c%d", &b.edition, &b.id) != 2) return 1;
    puts(a.id == b.id ? "same" : "diff");
    return 0;
}`,
    ["a.id == b.id","a.id == b.id && a.edition == b.edition"],
    [["B 10","diff"],["A 10","same"],["A 9","diff"]],
    "结构体大小为什么可能大于成员大小之和？", ["一定有隐藏的指针","存在对齐填充","自动复制一份成员"], 1,
    "填充让字段和数组里的下一条记录满足实现要求。",
  ),
])

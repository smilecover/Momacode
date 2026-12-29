import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(10, "数据结构与回调", "操作链表、栈、队列与排序器", [
  lesson(
    "c", "单链表与节点遍历", 16,
    "每个节点用 next 保存后继地址，末尾以空指针表示。结构体里可以放一个指向同类对象的指针，因为指针本身大小已知。",
    "从头开始，先访问当前节点再沿 next 前进。这里节点的存储属于 main，求和函数只借用它们，不需要释放。",
    "释放动态链表要在 free 之前先保存 next。释放后再读取字段会访问失效对象。",
    "把链表头传成 NULL，再画出头插一个节点后的各条连接。",
    "遍历所有节点并求和，包含尾节点。",
    String.raw`#include <stdio.h>

typedef struct Node {
    int value;
    struct Node *next;
} Node;

int sum(const Node *p) {
    int s = 0;
    while (p && p->next) {
        s += p->value;
        p = p->next;
    }
    return s;
}

int main(void) {
    Node b = {7, NULL};
    Node a = {3, &b};
    printf("%d\n", sum(&a));
    return 0;
}`,
    ["p && p->next","p"],
    [["","10"]],
    "空链表的入口通常是什么？", ["第一个数据的地址","任意未初始化指针","NULL"], 2,
    "空指针明确表示没有节点。",
  ),
  lesson(
    "c", "顺序栈与后进先出", 15,
    "栈只在一端操作。top 保存当前元素个数，入栈写入 a[top] 后递增，出栈先递减再读取。",
    "加入 2 和 7 后 top 为 2，有效下标是 0 与 1。弹出时要检查非空，再获取下标 1。",
    "下标使用无符号数时，从零递减会产生很大的值。空栈检查要放在递减之前。",
    "增加压入函数，检查满栈后原有元素是否仍可读。",
    "读取至多四个整数，按相反顺序逐行弹出。",
    String.raw`#include <stdio.h>

int main(void) {
    int stack[4];
    size_t top = 0;
    while (top < 4 && scanf("%d", &stack[top]) == 1)
        ++top;
    while (top > 0) {
        --top;
        printf("%d\n", stack[0]);
    }
    return 0;
}`,
    ["0]","top]"],
    [["2 7","7\n2"],["3 6 9","9\n6\n3"],["",""]],
    "最后压入的元素何时弹出？", ["最后一个","第一个","按数值排序后"], 1,
    "栈顶对应最近加入的元素。",
  ),
  lesson(
    "c", "环形队列与取模", 16,
    "队列先进先出。数组实现时让 head 标记队首，用 count 区分空和满。插入位置为 head 加当前长度后对容量取余。",
    "容量 4、队首下标 3 时，下一项在下标 0。只移动下标即可完成出队，不必把所有元素向前搬。",
    "对容量取余之前要保证容量非零。不要在已满队列里覆盖未处理元素。",
    "从空队列开始交错执行入队与出队，验证每个元素恰好处理一次。",
    "取出从下标 3 开始、长度为 3 的环形队列中的全部元素。",
    String.raw`#include <stdio.h>

int main(void) {
    int data[4] = {22, 33, 0, 11};
    size_t head = 3, count = 3;
    while (count > 0) {
        printf("%d\n", data[head]);
        head = (head + 1) % 3;
        --count;
    }
    return 0;
}`,
    ["% 3;","% 4;"],
    [["","11\n22\n33"]],
    "回绕使用的除数是什么？", ["剩余元素数","队首编号","底层数组容量"], 2,
    "容量决定可用下标范围，当前长度只控制有多少项有效。",
  ),
  lesson(
    "c", "函数指针与 qsort", 17,
    "函数指针保存一段具有指定签名的可调用逻辑。qsort 接收基地址、元素数、元素大小和比较回调，允许同一个排序入口适配不同记录。",
    "比较函数通过 const void * 接收元素地址，按真实类型解引用。负值表示左边排在前面，零表示等价，正值表示左边靠后。",
    "用 x - y 作比较可能有符号溢出。比较关系的结果分别为 0 或 1，两者相减更稳妥。",
    "改按绝对值排序，额外考虑最小负整数无法安全取正的情况。",
    "升序排列三个整数并保留重复项。",
    String.raw`#include <stdio.h>
#include <stdlib.h>

int compare(const void *lhs, const void *rhs) {
    int x = *(const int *)lhs, y = *(const int *)rhs;
    return (x < y) - (x > y);
}

int main(void) {
    int a[3];
    if (scanf("%d%d%d", &a[0], &a[1], &a[2]) != 3) return 1;
    qsort(a, 3, sizeof a[0], compare);
    printf("%d %d %d\n", a[0], a[1], a[2]);
    return 0;
}`,
    ["(x < y) - (x > y)","(x > y) - (x < y)"],
    [["3 -1 2","-1 2 3"],["2 0 2","0 2 2"]],
    "回调返回零表示什么？", ["停止排序","左项更小","两个元素按此规则等价"], 2,
    "排序只要求比较规则一致，等价记录不必每个字段都相同。",
  ),
])

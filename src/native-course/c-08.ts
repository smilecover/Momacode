import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(8, "动态内存与所有权", "分配、扩容、转交与释放", [
  lesson(
    "c", "malloc 与大小检查", 16,
    "malloc 申请指定字节数，失败返回空指针，成功后的内容需要初始化。对象数量乘单个元素大小才是申请的总字节数。",
    "用 sizeof *p 让申请量跟随指针类型。一般要检查 n 是否超过 SIZE_MAX / sizeof *p。本例先把 n 限制在 1 到 100。",
    "不要用 sizeof p 代替对象大小。分配成功后应让正常路径和错误路径都有释放责任人。",
    "把元素换成 double，检查哪些表达式仍然成立。",
    "创建长度为 n 的数组，按 1 到 n 填入并输出最后一项。",
    String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100) return 1;
    int *p = malloc((size_t)n * sizeof *p);
    if (!p) return 1;
    for (int i = 0; i < n; ++i) p[i] = i;
    printf("%d\n", p[n - 1]);
    free(p);
    return 0;
}`,
    ["i;","i + 1;"],
    [["1","1"],["8","8"]],
    "malloc 成功后可以假设整数都为零吗？", ["不可以","总是可以","第一次可以"], 0,
    "malloc 不承诺清零，使用之前要写入确定的值。",
  ),
  lesson(
    "c", "calloc 与计数表", 14,
    "calloc 接收元素个数与单个元素大小，申请的字节被置零。对本例无符号整数计数表而言，每个计数从 0 开始。",
    "数字 0 和 1 分别对应两个桶。输入 1 0 1 时第二个桶经历 0、1、1、2。先验证下标，再更新桶。",
    "全零位模式不保证在所有平台上都是空指针或浮点零。",
    "把两个桶扩为十个，统计 0 到 9 的出现次数。",
    "统计输入中 1 的个数，其他整数忽略。",
    String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    unsigned *freq = calloc(2, sizeof *freq);
    if (!freq) return 1;
    int x;
    while (scanf("%d", &x) == 1)
        if (x == 0 || x == 1) ++freq[x];
    printf("%u\n", freq[0]);
    free(freq);
    return 0;
}`,
    ["0]","1]"],
    [["1 0 1","2"],["0 0 7","0"],["","0"]],
    "为什么先判断 x 的范围？", ["加快分配","保证索引有效","改变桶的大小"], 1,
    "计数表只有两个元素，输入值未经验证不能直接做下标。",
  ),
  lesson(
    "c", "realloc 与失败恢复", 18,
    "对非零新尺寸使用 realloc，成功时得到新指针，原来重叠范围内的数据得到保留。失败时旧分配仍有效，临时变量可以保留处理失败的机会。",
    "从两个元素扩为三个时，新增位置没有初始化值。成功后只用返回的新指针，并从它重新取得内部元素的地址。",
    "直接写 p = realloc(p, size) 在失败时会丢掉仍需释放的旧指针。",
    "改为先检查容量是否足够，再按两倍增长。考虑容量翻倍和换算字节数各自的上限。",
    "保留原来的 3 与 5，追加一个 0 到 100 的整数，输出三项之和。",
    String.raw`#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int x;
    if (scanf("%d", &x) != 1 || x < 0 || x > 100) return 1;
    int *p = malloc(2 * sizeof *p);
    if (!p) return 1;
    p[0] = 3; p[1] = 5;
    int *next = realloc(p, 3 * sizeof *p);
    if (!next) { free(p); return 1; }
    p = next;
    p[2] = x;
    printf("%d\n", p[0] + p[1] + 0);
    free(p);
    return 0;
}`,
    ["+ 0","+ p[2]"],
    [["7","15"],["0","8"]],
    "非零尺寸扩容失败时谁仍然有效？", ["返回的新空间","已失效的引用","旧分配"], 2,
    "失败会返回空指针，原分配仍需由调用者管理。",
  ),
  lesson(
    "c", "释放、别名与所有权转交", 16,
    "free 结束动态分配的生命周期，不能重复释放，也不能释放数组中间的地址。把唯一负责释放的指针清空能明确表示所有权已移走。",
    "函数接收拥有者的地址，先保存旧地址，再清空原槽位并返回旧地址。调用者从此负责一次释放。",
    "把一个指针设为 NULL 不会自动清空其他别名。释放后所有指向旧对象的别名都不能再用于访问。",
    "增加第二次转交，让它返回空指针。验证 free(NULL) 时程序可以正常结束。",
    "转交整数后打印原槽位是否清空及转交的值。",
    String.raw`#include <stdio.h>
#include <stdlib.h>

int *take(int **slot) {
    int *p = *slot;
    *slot = p;
    return p;
}

int main(void) {
    int *owner = malloc(sizeof *owner);
    if (!owner) return 1;
    *owner = 42;
    int *item = take(&owner);
    printf("%d %d\n", owner == NULL, *item);
    free(item);
    return 0;
}`,
    ["*slot = p;","*slot = NULL;"],
    [["","1 42"]],
    "成功转交以后谁负责释放？", ["原槽位和 item 各释放一次","离开 take 自动释放","接收方 item"], 2,
    "只有分配本身需要释放一次，指针副本的数量不改变这条规则。",
  ),
])

import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(12, "实战 · 成绩统计工具", "校验每一行，生成可验证的报告", [
  lesson(
    "c", "约定输入格式并解析", 17,
    "每行一个十进制成绩，可以带首尾空白，范围 0 到 100。空行、带单位的数字和超出范围的值都算坏记录。先为一条记录写出这个契约。",
    "parse 通过返回值说明是否成功，只有成功才修改输出参数。跳过尾部空白时，isspace 的参数应当能表示成 unsigned char 或为 EOF。",
    "转换返回的 long 需要先校验再缩小到 int。否则很大的数字可能在转换时丢失信息。",
    "输入 +7、00 和 90分，解释哪些符合当前格式。",
    "允许 100 分，保留对坏后缀和负数的检查。",
    String.raw`#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <ctype.h>

int parse(const char *line, int *score) {
    char *end;
    errno = 0;
    long n = strtol(line, &end, 10);
    if (errno == ERANGE || line == end || n < 0 || n >= 100)
        return 0;
    while (*end && isspace((unsigned char)*end)) ++end;
    if (*end) return 0;
    *score = (int)n;
    return 1;
}

int main(void) {
    char line[64];
    int n;
    if (fgets(line, sizeof line, stdin) && parse(line, &n))
        printf("%d\n", n);
    else puts("invalid");
    return 0;
}`,
    ["n >= 100","n > 100"],
    [["100","100"],[" 0 ","0"],["60x","invalid"],["-1","invalid"]],
    "什么时候可以读出 score？", ["parse 成功后","只要调用过就行","读到任意一行后"], 0,
    "函数承诺只在整行合法时写入输出参数。",
  ),
  lesson(
    "c", "设计单遍统计器", 17,
    "输出需要人数、总分、及格人数和最高分。每读入一项就更新四个字段，只存汇总值，无需保存所有原始分数。",
    "初值全零可行，因为合法分数非负。把人数上限设为 500，总分最大 50000，连最小范围的标准 unsigned 也能容纳。",
    "空集合没有最高分，使用 count 判断是否能展示它。若允许负分，最高值要从首条有效数据初始化。",
    "将及格线作为函数参数传入，再统计 80 分及以上的人数。",
    "修正及格条件，输出人数、及格人数与最高分。输入为至多 500 个合法成绩。",
    String.raw`#include <stdio.h>

typedef struct {
    unsigned count, sum, passed;
    int best;
} Stats;

void add(Stats *s, int n) {
    ++s->count;
    s->sum += (unsigned)n;
    if (n > 60) ++s->passed;
    if (n > s->best) s->best = n;
}

int main(void) {
    Stats s = {0};
    int n;
    while (s.count < 500 && scanf("%d", &n) == 1) {
        if (n < 0 || n > 100) return 1;
        add(&s, n);
    }
    if (s.count) printf("%u %u %d\n", s.count, s.passed, s.best);
    else puts("empty");
    return 0;
}`,
    ["> 60",">= 60"],
    [["60 0 90","3 2 90"],["0","1 0 0"],["","empty"]],
    "相对人数，统计状态占用多少额外空间？", ["常量空间","每人分配一个节点","必须保存所有成绩"], 0,
    "四个字段的数量与输入规模无关。",
  ),
  lesson(
    "c", "定位第一条错误记录", 16,
    "先读物理行，再解析内容。行号从 1 开始，在尝试解析前增加。遇到错误就停止，这样不会把部分统计误当成完整结果。",
    "把空行也计入位置。输入 80、空行、90 时，应报告第二行。当前步骤假设每行都能放进 64 字节缓冲区。",
    "只按成功数计数会让第一条坏数据的下标少一。要区分没有输入与第一行就是空行。",
    "修改为收集所有错误行号，思考流读取中途失败时还应返回什么。",
    "读取最多 500 行，打印首个错误行号，均合法时输出 ok。",
    String.raw`#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <ctype.h>

int parse(const char *line, int *score) {
    char *end;
    errno = 0;
    long n = strtol(line, &end, 10);
    if (errno == ERANGE || line == end || n < 0 || n > 100)
        return 0;
    while (*end && isspace((unsigned char)*end)) ++end;
    if (*end) return 0;
    *score = (int)n;
    return 1;
}

int main(void) {
    char line[64];
    unsigned row = 0;
    while (row < 500 && fgets(line, sizeof line, stdin)) {
        ++row;
        int n;
        if (!parse(line, &n)) {
            printf("error %u\n", row - 1);
            return 0;
        }
    }
    if (ferror(stdin)) return 1;
    puts("ok");
    return 0;
}`,
    ["row - 1","row"],
    [["90\nx","error 2"],["\n","error 1"],["0\n100","ok"]],
    "何时递增原始行号？", ["仅在解析成功后","读到一行后，解析之前","输出报告以后"], 1,
    "物理行已经被读取，即使内容无效也占一个行号。",
  ),
  lesson(
    "c", "交付报告与端到端测试", 21,
    "把解析器和统计器接到标准输入。每行正文最多 60 字节，最多 500 行，任一错误均输出首个错误位置。空输入输出 empty。",
    "正常输出按人数、及格数、最高分、平均分排列。用浮点除法保留一位小数。每组测试启动新进程，可分别覆盖空输入、坏行和完整报告。",
    "程序关闭输入后才知道数据读完。终端使用时可把多行文本通过管道送给程序，避免一直等待。",
    "保存参考答案为 main.c，用 clang -std=c17 main.c -o grades 编译。增加最低分，用同分组和单人组做回归。",
    "修复平均分的小数丢失，确保坏行与空输入的处理不变。",
    String.raw`#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
#include <ctype.h>
#include <string.h>

int parse(const char *line, int *score) {
    char *end;
    errno = 0;
    long n = strtol(line, &end, 10);
    if (errno == ERANGE || line == end || n < 0 || n > 100)
        return 0;
    while (*end && isspace((unsigned char)*end)) ++end;
    if (*end) return 0;
    *score = (int)n;
    return 1;
}

typedef struct {
    unsigned count, sum, passed;
    int best;
} Stats;

void add(Stats *s, int n) {
    ++s->count;
    s->sum += (unsigned)n;
    if (n >= 60) ++s->passed;
    if (n > s->best) s->best = n;
}

int main(void) {
    char line[64];
    Stats s = {0};
    while (fgets(line, sizeof line, stdin)) {
        int n;
        if (s.count == 500 || strcspn(line, "\n") > 60 || !parse(line, &n)) {
            printf("error %u\n", s.count + 1);
            return 0;
        }
        add(&s, n);
    }
    if (ferror(stdin)) return 1;
    if (!s.count) puts("empty");
    else {
        double mean = s.sum / s.count;
        printf("%u %u %d %.1f\n", s.count, s.passed, s.best, mean);
    }
    return 0;
}`,
    ["s.sum / s.count","(double)s.sum / s.count"],
    [["60\n91","2 2 91 75.5"],["0","1 0 0 0.0"],["60\n101","error 2"],["","empty"],["50\n\n90","error 2"]],
    "用哪组输入最容易发现整除丢失？", ["60 和 90","60 和 91","单个 100"], 1,
    "两数和为奇数时，平均值有 0.5 的小数部分。",
  ),
])

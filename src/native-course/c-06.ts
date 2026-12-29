import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(6, "字符串与文本解析", "处理长度、容量和无效输入", [
  lesson(
    "c", "终止符与字节长度", 13,
    "C 字符串以零字符结尾。strlen 数到第一个终止符为止，sizeof 计算对象的总字节数，包含没用到的空间。",
    "char text[16] 存入 cat 和终止符后还有 12 字节。UTF-8 文本可能用多个字节表示一个字符。",
    "确定有终止符才能调用 strlen。%15s 留了一个终止符位置。",
    "输入中文单词，用 UTF-8 的字节数解释结果。",
    "读取至多 15 字节的单词，输出不含终止符的字节数。",
    String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char text[16];
    if (scanf("%15s", text) != 1) return 1;
    printf("%zu\n", sizeof text);
    return 0;
}`,
    ["sizeof text","strlen(text)"],
    [["cat","3"],["abc123","6"]],
    "字符串 \"cat\" 最少占几个 char？", ["3","16","4"], 2,
    "三个字符后还要一个零字节。",
  ),
  lesson(
    "c", "fgets 与换行清理", 14,
    "fgets 最多读容量减一的字符，读到换行时把它留在缓冲区，再附加终止符。先检查读取是否成功。",
    "strcspn 返回遇到指定字符集合前的长度。定位回车或换行，把对应位置清零，内部空格就能保留。",
    "没有读到换行时不能盲删最后一个字符，可能遇到了文件末尾或行过长。",
    "输入超过 31 字节的行，练习丢弃超长行的剩余部分。",
    "读一行短文本，输出去掉回车换行后的长度。",
    String.raw`#include <stdio.h>
#include <string.h>

int main(void) {
    char s[32];
    if (!fgets(s, sizeof s, stdin)) return 0;
    s[strcspn(s, " ")] = '\0';
    printf("%zu\n", strlen(s));
    return 0;
}`,
    ["\" \"","\"\\r\\n\""],
    [["A B","3"],["abc","3"],["\n","0"]],
    "没有换行时 strcspn 返回什么？", ["固定为零","字符串长度","负数"], 1,
    "整段都不含指定字符时，结果就是终止符所在下标。",
  ),
  lesson(
    "c", "带容量的格式化写入", 15,
    "snprintf 同时接收输出数组和容量。容量大于零且格式化成功时，最多写入容量减一的内容并附加终止符。",
    "返回值是空间足够时本应写入的字符数，不含终止符。容量 6 只能完整保存 5 字节正文。先排除负值错误再比较容量。",
    "截断后用返回值作为实际写入量做指针加法，可能定位到缓冲区之外。",
    "先用 snprintf(NULL, 0, ...) 测量长度，再分配空间。",
    "生成带 ID 前缀的编号，无法完整放入时输出 long。",
    `#include <stdio.h>

int main(void) {
    char out[6], name[16];
    if (scanf("%15s", name) != 1) return 1;
    int n = snprintf(out, sizeof out, "ID%s", name);
    if (n < 0) return 1;
    puts((size_t)n > sizeof out ? "long" : out);
    return 0;
}`,
    ["> sizeof",">= sizeof"],
    [["123","ID123"],["1234","long"],["X","IDX"]],
    "n 等于容量时发生了什么？", ["刚好完整","正文被截断","函数必定报错"], 1,
    "完整保存 n 个字符还需额外的终止符位置。",
  ),
  lesson(
    "c", "strtol 与完整校验", 17,
    "strtol 尝试按给定进制解析整数。end 指向首个未消费的字符，若没有读到数字，它等于起点。",
    "解析 12x 会得到数值 12，end 仍指向 x。读到了数字、没有剩余字符、没有越界且值满足业务范围，整项才合法。",
    "调用前重置 errno。返回 0 既可能是合法的零，也可能根本没读到数字。",
    "试试负数、十六进制前缀和超过 long 范围的十进制数。",
    "验证一个小于 64 字节、值在 0 到 100 的十进制单词。",
    String.raw`#include <stdio.h>
#include <stdlib.h>
#include <errno.h>

int main(void) {
    char word[64], *end;
    if (scanf("%63s", word) != 1) return 1;
    errno = 0;
    long n = strtol(word, &end, 10);
    if (errno == ERANGE || end == word || n < 0 || n > 100)
        puts("invalid");
    else printf("%ld\n", n);
    return 0;
}`,
    ["n < 0","*end != '\\0' || n < 0"],
    [["12x","invalid"],["0","0"],["101","invalid"],["100","100"]],
    "区分 12 与 12x 要检查什么？", ["end 指向的字符","仅比较返回值","只检查 errno"], 0,
    "合法前缀足以让转换成功，剩下的内容还要额外检查。",
  ),
])

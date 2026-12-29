import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(9, "位运算与文件流", "从二进制字段到读写错误", [
  lesson(
    "c", "位掩码与标志组合", 14,
    "用一个无符号整数的不同位记录互不排斥的状态。1u 左移 k 位得到只有第 k 位为一的掩码。按位或用于设置，按位与用于筛选。",
    "数值 6 的低三位是 110。用 010 作掩码后得到 010，判断它是否非零即可，不必与 1 比较。",
    "逻辑与 && 只判断两个操作数的真假，无法挑出指定位。移位数必须小于提升后的类型宽度。",
    "把 flags & ~mask 用于清除，再用 flags ^ mask 翻转两次。",
    "判断读取的无符号数中第 1 位是否置位，最低位编号为 0。",
    `#include <stdio.h>

int main(void) {
    unsigned flags;
    if (scanf("%u", &flags) != 1) return 1;
    const unsigned mask = 1u << 1;
    puts((flags | mask) ? "on" : "off");
    return 0;
}`,
    ["| mask","& mask"],
    [["6","on"],["1","off"],["0","off"]],
    "要开启某一位且保留其他位用什么？", ["按位或","逻辑非","取余"], 0,
    "与掩码做按位或，只会强制掩码选中的位置为一。",
  ),
  lesson(
    "c", "定宽整数与字节序", 16,
    "协议需要显式规定各字节的含义。大端序把高位字节放在前面。读取两个 0 到 255 的数时，可将高字节左移 8 位再与低字节组合。",
    "输入 1 和 2 表示 1 × 256 + 2，结果是 258。显式运算能避免主机字节序和未对齐访问影响解码。",
    "小整数参与运算会先提升。处理更宽字段时，先转成足够宽的无符号类型再移位。",
    "反向用右移与 255u 掩码拆开结果，验证两字节往返一致。",
    "按大端规则组合两个字节，以十进制输出。",
    String.raw`#include <stdio.h>
#include <stdint.h>

int main(void) {
    unsigned a, b;
    if (scanf("%u%u", &a, &b) != 2 || a > 255 || b > 255) return 1;
    uint16_t word = (uint16_t)((a << 4) | b);
    printf("%u\n", (unsigned)word);
    return 0;
}`,
    ["4","8"],
    [["1 2","258"],["255 255","65535"],["0 7","7"]],
    "两个字节交换顺序后一定不变吗？", ["总是相同","总是不同","只有两个字节相同时不变"], 2,
    "顺序决定每一项的权重，相同字节交换才保持原值。",
  ),
  lesson(
    "c", "字符流、EOF 与错误", 14,
    "stdin 与文件都可以通过 FILE 指针访问。fgetc 返回 int，使调用者能在常用平台上同时表示一个无符号字节和文件结束标记 EOF。",
    "读到 EOF 后用 ferror 区分故障与正常结束。统计行时用状态变量记录上一字节，最后一行即使缺少换行也可能有效。",
    "用 char 接收 fgetc 可能把正常字节误判为 EOF。feof 也不能预言下一次读取。",
    "改写为统计空白分隔的单词数，记录是否处于单词内部。",
    "统计文本中的换行符数量，保留空行，空输入返回零。",
    String.raw`#include <stdio.h>

int main(void) {
    int ch;
    unsigned lines = 0;
    while ((ch = fgetc(stdin)) != EOF) {
        if (ch == ' ') ++lines;
    }
    if (ferror(stdin)) return 1;
    printf("%u\n", lines);
    return 0;
}`,
    ["' '","'\\n'"],
    [["A\n\nB","3"],["one two","1"],["","0"]],
    "为何读取结果用 int 保存？", ["提高文件容量","还要表示 EOF","用于读取四个字节"], 1,
    "一次只读取一个字节，返回类型还要容纳额外的结束标记。",
  ),
  lesson(
    "c", "二进制文件、定位与关闭", 17,
    "fopen 的 rb 和 wb 分别表示二进制读和写，写模式可能截断旧文件。这里用 tmpfile 创建可读写的临时文件，关闭后由系统清理。",
    "fwrite 与 fread 返回成功处理的元素数。从写切换到读时用 fseek 定位，检查返回值。文件最后要 fclose，以便发现延迟写入错误。",
    "指针随读写移动。写完直接读取可能停在文件末尾。",
    "把偏移设为 2，随后请求两个字节。比较短读、feof 和 ferror。",
    "写入三个字节，再定位到第二个字节并输出其值。",
    String.raw`#include <stdio.h>

int main(void) {
    FILE *f = tmpfile();
    if (!f) return 1;
    unsigned char data[] = {11, 22, 33}, b;
    int ok = fwrite(data, 1, 3, f) == 3
        && fseek(f, 0, SEEK_SET) == 0
        && fread(&b, 1, 1, f) == 1;
    if (fclose(f) != 0 || !ok) return 1;
    printf("%u\n", (unsigned)b);
    return 0;
}`,
    ["0, SEEK_SET","1, SEEK_SET"],
    [["","22"]],
    "文件第一个字节的绝对偏移是多少？", ["0","1","取决于字节序"], 0,
    "SEEK_SET 从文件起点度量偏移。",
  ),
])

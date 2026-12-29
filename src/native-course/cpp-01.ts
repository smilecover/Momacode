import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(1, "现代 C++ 起步", "从标准流到范围循环", [
  lesson(
    "cpp", "编译、命名空间与输出流", 12,
    "把程序保存为 main.cpp，执行 clang++ -std=c++20 main.cpp -o hello。编译器需要 C++ 标准库头文件，链接器再把运行库接入程序。桌面练习会完成这两个步骤。",
    "iostream 提供标准流。std 是标准库的命名空间，:: 限定名称。对 cout 使用 << 依次输出值，它会根据值的类型选择重载。",
    "使用 clang++ 驱动链接 C++ 程序。链接错误和源代码语法错误发生在不同阶段。",
    "增加一行输出整数 42。比较换行符与 std::endl，后者还会主动刷新缓冲区。",
    "依次输出 C++、一个空格与数字 20。",
    String.raw`#include <iostream>

int main() {
    std::cout << "C++" << ' ' << 17 << '\n';
    return 0;
}`,
    ["17","20"],
    [["","C++ 20"]],
    "std::cout 中 :: 的用途？", ["限定名称所属的作用域","开始注释","刷新缓冲区"], 0,
    "std::cout 指明要找标准命名空间里的 cout。",
  ),
  lesson(
    "cpp", "初始化、auto 与类型转换", 14,
    "花括号初始化可以阻止许多窄化转换。int n{} 先得到 0。std::cin >> n 尝试把输入转换为整数，可以在 if 中判断读取是否成功。",
    "auto 根据右侧表达式的静态类型推断变量类型。把距离除以 2 得到整数商，使用 2.0 则得到 double。输出格式通过 fixed 和 setprecision 单独控制。",
    "auto 不会根据左侧变量的用途恢复被整数除法截掉的小数。",
    "将变量声明改为 int n{2.5}，观察编译诊断，再尝试显式 static_cast<int>。",
    "读取整数距离，输出一半，保留一位小数。",
    String.raw`#include <iostream>
#include <iomanip>

int main() {
    int n{};
    if (!(std::cin >> n)) return 1;
    const auto half = n / 2;
    std::cout << std::fixed << std::setprecision(1) << half << '\n';
    return 0;
}`,
    ["2;","2.0;"],
    [["5","2.5"],["0","0.0"],["-7","-3.5"]],
    "auto x = 3 / 2 的类型是什么？", ["double","由运行时的输入决定","int"], 2,
    "两个操作数都是 int，自动推断得到 int。",
  ),
  lesson(
    "cpp", "字符串与整行输入", 13,
    "std::string 管理字符序列及其存储，离开作用域时自动释放。流提取运算符读取一个单词，std::getline 则读取一整行并丢弃分隔换行。",
    "输入 Ada Lovelace 时，单词读取只得到 Ada。getline 能保留中间的空格。空行和文件结束不同，可以根据流状态区分。",
    "混用 >> 和 getline 时，之前留下的换行可能让下一次读取立刻结束。",
    "输入带前导空格的名字，再用 std::ws 观察首部空白如何变化。",
    "保留完整书名，给输出加上方括号。",
    String.raw`#include <iostream>
#include <string>

int main() {
    std::string title;
    std::cin >> title;
    std::cout << '[' << title << "]\n";
    return 0;
}`,
    ["std::cin >> title;","std::getline(std::cin, title);"],
    [["Modern C++","[Modern C++]"],["a","[a]"],["","[]"]],
    "读取含空格的一行用什么？", ["std::cin >> title","std::getline","title.size()"], 1,
    "getline 读到行分隔符，默认的字符串提取在空白处停止。",
  ),
  lesson(
    "cpp", "条件、循环与函数", 15,
    "函数把判断条件命名。bool 表达真或假，>= 同时接受大于和等于。while 在每轮先读取一个值，读到输入末尾或无效文本时停止。",
    "把计数器放在循环外。对 59、60、61 依次执行判断，计数器应经过 0、1、2。只有读取成功时才使用刚得到的分数。",
    "以 eof() 为循环条件可能多处理一次旧值。直接用提取表达式作条件。",
    "把条件改为落在闭区间 60 到 100，给第一组输入追加 101。",
    "统计所有不低于 60 的分数，空输入返回 0。",
    String.raw`#include <iostream>

bool passed(int score) {
    return score > 60;
}

int main() {
    int score{};
    int count{};
    while (std::cin >> score) {
        if (passed(score)) ++count;
    }
    std::cout << count << '\n';
    return 0;
}`,
    ["> 60",">= 60"],
    [["59 60 61","2"],["60 60","2"],["","0"]],
    "在哪一步能确认当前分数可用？", ["本次提取成功后","判断还未到 EOF 时","进入 main 时"], 0,
    "输入流可能在本次提取时才遇到文件末尾或格式错误。",
  ),
])

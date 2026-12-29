import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(10, "错误、文件与工程实践", "用类型表达失败并拆分工程", [
  lesson(
    "cpp", "optional 与数值解析", 16,
    "optional<int> 表达有一个整数或没有结果。它将合法的零与缺失分开。from_chars 使用首尾指针解析，返回停止位置和错误码。",
    "检查 ec 可识别无效或越界的值，检查 ptr 到达末尾才能排除 12kg 这样的合法前缀。整数版本不会主动跳过空白。",
    "if (result) 判断是否有值，if (*result) 判断存储值是否非零，后者必须先确认有值。",
    "比较空行、0、前导空格与超大整数。若要返回失败原因，应如何扩展接口？",
    "只接受完整的十进制整数行，失败输出 invalid。",
    `#include <iostream>
#include <charconv>
#include <optional>
#include <string>
#include <system_error>

std::optional<int> number(const std::string& s) {
    int n{};
    auto end = s.data() + s.size();
    auto result = std::from_chars(s.data(), end, n);
    if (result.ec != std::errc{}) return std::nullopt;
    return n;
}

int main() {
    std::string line;
    std::getline(std::cin, line);
    if (auto n = number(line)) std::cout << *n;
    else std::cout << "invalid";
    return 0;
}`,
    [") return std::nullopt;"," || result.ptr != end) return std::nullopt;"],
    [["12x","invalid"],["0","0"],["","invalid"],["-12","-12"]],
    "输入 0 时 optional 应处于什么状态？", ["没有值","抛出异常","有值，内容为零"], 2,
    "结果是否存在与数值真假相互独立。",
  ),
  lesson(
    "cpp", "variant 与访问器", 16,
    "当接口要保留多种结果及对应数据时，variant 用类型列出允许的选项。它在同一时刻通常持有其中一项，并记录当前类型。",
    "std::visit 把活跃成员交给访问器。泛型 Lambda 需要能处理每个候选类型，这里整数和字符串都支持流输出。",
    "直接 std::get 取不匹配的类型会抛出 bad_variant_access。若只想试探类型可用 get_if。",
    "尝试加入自定义错误结构体，给访问器写能处理新成员的分支。",
    "负数输出 negative，非负数保留原值。",
    `#include <iostream>
#include <variant>
#include <string>

using Result = std::variant<int, std::string>;
Result parse_count(int n) {
    if (n <= 0) return std::string{"negative"};
    return n;
}

int main() {
    int n{};
    if (!(std::cin >> n)) return 1;
    Result r = parse_count(n);
    std::visit([](const auto& v) { std::cout << v; }, r);
    return 0;
}`,
    ["<= 0","< 0"],
    [["-1","negative"],["0","0"],["3","3"]],
    "访问器必须覆盖哪些类型？", ["仅第一个","仅当前测试的类型","variant 的所有候选类型"], 2,
    "所有可能的调用都需要在编译时成立。",
  ),
  lesson(
    "cpp", "异常传播与强保证", 17,
    "throw 可以把错误交给更外层的处理代码。异常传播期间已经构造完成的局部对象会随着栈展开而析构，通常按 const 引用捕获异常。",
    "强异常保证要求失败后可观察状态保持不变。先验证非负约束，全部满足后再把候选值提交给账户。",
    "RAII 能清理资源，但不会自动撤销业务对象已经完成的赋值。",
    "把输入校验移动到单独函数，用断点观察失败路径上哪些代码不会执行。",
    "余额初始为 10，拒绝负值并保留原余额。",
    `#include <iostream>
#include <stdexcept>

void set_balance(int& current, int n) {
    current = n;
    if (n < 0) throw std::invalid_argument("negative");
}

int main() {
    int balance = 10, n{};
    if (!(std::cin >> n)) return 1;
    try {
        set_balance(balance, n);
    } catch (const std::invalid_argument&) {
        std::cout << "error ";
    }
    std::cout << balance;
    return 0;
}`,
    ["current = n;\n    if (n < 0) throw std::invalid_argument(\"negative\");","if (n < 0) throw std::invalid_argument(\"negative\");\n    current = n;"],
    [["-2","error 10"],["0","0"],["27","27"]],
    "强异常保证意味着什么？", ["失败时可观察状态不变","程序不可能失败","所有错误都被忽略"], 0,
    "先校验再提交，失败路径没有写操作。",
  ),
  lesson(
    "cpp", "文件流、测试替身与 CMake", 18,
    "让函数依赖 std::istream&，同一套逻辑就能接收 std::cin、ifstream 或 istringstream。测试时传内存流，便于构造空输入、坏行和没有尾换行的文本。",
    "外部使用 std::ifstream in{\"notes.txt\"} 打开文件，检查 in 再调用 count_lines(in)。用 CMake 的 add_executable 建立目标，target_compile_features 加上 cxx_std_20，在独立的 build 目录构建。",
    "打开文件失败和文件为空有不同含义。读取后还应区分 badbit 表示的 I/O 错误与正常到达末尾。",
    "把函数声明放进头文件、实现放进 .cpp。执行 cmake -S . -B build 和 cmake --build build，再用 CTest 注册边界测试。",
    "让统计函数只计算非空行，并接受流输入。",
    `#include <iostream>
#include <string>
#include <sstream>
#include <fstream>

int count_lines(std::istream& in) {
    int count = 0;
    std::string line;
    while (std::getline(in, line)) {
        ++count;
    }
    return count;
}

int main() {
    std::cout << count_lines(std::cin);
    return 0;
}`,
    ["++count;","if (!line.empty()) ++count;"],
    [["a\n\nb","2"],["\n","0"],["","0"]],
    "为什么使用 istream 引用？", ["允许替换不同来源的输入流","把整个文件复制进函数","让文件自动排序"], 0,
    "算法只依赖读操作，输入来源由调用者决定。",
  ),
])

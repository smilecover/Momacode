import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(2, "函数、引用与视图", "理解传值、借用和有效期", [
  lesson(
    "cpp", "引用参数与原地修改", 14,
    "按值参数有自己的一份对象。引用参数 int& 为调用者的整数提供另一个名字，给引用赋值会直接写回原对象。与 C 中的指针参数相比，调用时无需显式取地址。",
    "输入 3 时 main 中的 n 是 3。按值版本只修改局部副本。换成引用后，函数里的 ++x 使 n 同步变为 4。",
    "引用必须初始化，之后赋值改变所指对象的值，不能把引用重新绑定到其他对象。",
    "用指针 int* 重写函数，比较调用方式和空指针检查的必要性。",
    "修改参数声明，让调用者的计数增加 1。输入范围 0 到 100。",
    String.raw`#include <iostream>

void advance_one(int x) {
    ++x;
}

int main() {
    int n{};
    if (!(std::cin >> n) || n < 0 || n > 100) return 1;
    advance_one(n);
    std::cout << n << '\n';
    return 0;
}`,
    ["int x","int& x"],
    [["3","4"],["0","1"]],
    "int& x 在正确版本中代表什么？", ["调用者整数的别名","单独的副本","未初始化的指针"], 0,
    "函数通过另一个名字访问同一对象。",
  ),
  lesson(
    "cpp", "const 引用和可选指针", 14,
    "只读访问已有字符串时可以传 const std::string&，避免复制字符。指针允许使用 nullptr 表示找不到，调用者要先验证再解引用。",
    "函数只在输入长度足够时返回原对象地址。调用端的字符串在整个判断和输出期间都还存在。",
    "返回指向临时对象或局部副本的指针会留下悬空指针。const 只限制通过当前路径的修改。",
    "改成返回 bool，思考调用者已经拥有字符串时，是否真的需要指针。",
    "只接受至少三个字节的单词，过短输出 short。",
    String.raw`#include <iostream>
#include <string>

const std::string* eligible(const std::string& s) {
    return s.size() > 3 ? &s : nullptr;
}

int main() {
    std::string word;
    std::cin >> word;
    const auto* p = eligible(word);
    std::cout << (p ? *p : "short") << '\n';
    return 0;
}`,
    ["> 3",">= 3"],
    [["cat","cat"],["go","short"],["book","book"]],
    "哪项能自然表示没有对象？", ["nullptr","未初始化引用","空格字符"], 0,
    "空指针表达没有目标，必须先检查再访问。",
  ),
  lesson(
    "cpp", "重载与默认实参", 15,
    "同名函数可以根据参数类型或数量形成重载。编译器按实参匹配程度选择可行函数。默认实参允许省略尾部参数。",
    "传一个 int 会选择整数版本，传 double 会选择浮点版本。若想调用浮点版本，可以显式转换并提供精度参数。",
    "仅改变返回类型无法形成重载。默认实参与其他重载还可能使某个调用出现歧义。",
    "为整数版本再加一个可省略的参数，尝试解释单参数调用如何匹配。",
    "保留两个重载，使浮点标签使用默认一位小数。",
    String.raw`#include <iostream>
#include <iomanip>

void show(int n) {
    std::cout << "int " << n << '\n';
}

void show(double x, int precision = 2) {
    std::cout << "real " << std::fixed
              << std::setprecision(precision) << x << '\n';
}

int main() {
    int n{};
    if (!(std::cin >> n)) return 1;
    show(n);
    show(static_cast<double>(n));
    return 0;
}`,
    ["2","1"],
    [["2","int 2\nreal 2.0"],["0","int 0\nreal 0.0"]],
    "重载能否只依赖返回类型？", ["可以","仅 void 可以","不能"], 2,
    "普通函数调用的重载决议依赖参数，不能只靠期望的返回类型。",
  ),
  lesson(
    "cpp", "string_view 与切片", 16,
    "std::string_view 是字符范围的非拥有视图，可按值传递。substr 在视图上产生另一个视图，切分路径时无需为每个片段重新申请内存。",
    "find 返回分隔符的下标。要取冒号右侧内容，应从下标加一开始。未找到时先处理 npos，避免无符号数回绕。",
    "视图依赖原字符串的生命周期。原字符串被销毁或重新分配后，原视图可能失效，data() 也不保证以零结尾。",
    "改用 rfind 处理多个冒号，比较 a:b:c 的两个结果。",
    "读取键值行，输出第一个冒号之后的值，没有冒号输出 missing。",
    String.raw`#include <iostream>
#include <string>
#include <string_view>

std::string_view value(std::string_view s) {
    auto pos = s.find(':');
    if (pos == std::string_view::npos) return "missing";
    return s.substr(pos);
}

int main() {
    std::string line;
    std::getline(std::cin, line);
    std::cout << value(line) << '\n';
    return 0;
}`,
    ["pos);","pos + 1);"],
    [["id:42","42"],["abc","missing"],["key:",""]],
    "谁拥有 line 的字符数据？", ["main 里的 string","返回的视图","局部下标 pos"], 0,
    "视图只记录地址和长度，使用它时原字符串必须有效。",
  ),
])

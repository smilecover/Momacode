import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(4, "生命周期与 RAII", "跟踪析构、复制和移动", [
  lesson(
    "cpp", "作用域与析构顺序", 15,
    "对象在构造完成后承担清理责任，离开作用域时自动调用析构函数。RAII 利用这条规则把资源的取得与释放绑定到对象的生存期。",
    "外层先创建 A，内层再创建 B。离开内层时 B 先销毁，随后执行外层代码，最后才销毁 A。提前 return 也会触发正常的局部析构。",
    "局部指针变量销毁不会自动 delete 它指向的动态对象。资源要由具有清理行为的对象管理。",
    "把内层代码包入一个会提前返回的函数，检查标记顺序。",
    "修正析构标记，使创建用 +，释放用 -。",
    `#include <iostream>

struct Trace {
    char id;
    explicit Trace(char c) : id(c) { std::cout << '+' << id; }
    ~Trace() { std::cout << '!' << id; }
};

int main() {
    Trace a{'A'};
    {
        Trace b{'B'};
    }
    std::cout << '|';
    return 0;
}`,
    ["'!'","'-'"],
    [["","+A+B-B|-A"]],
    "谁最先被销毁？", ["外层的 A","两个同时","内层的 B"], 2,
    "内层块先结束，B 的生存期也先结束。",
  ),
  lesson(
    "cpp", "复制构造与复制赋值", 16,
    "用已有对象初始化新对象会选择构造函数。向已经存在的对象赋值会选择赋值运算符。默认复制按成员进行，std::string 的复制有独立的值语义。",
    "auto b = a 创建另一份笔记，auto& b = a 则只是别名。修改前者的第一字符，原内容应保持不变。",
    "裸指针成员的默认复制只复制地址。两个对象若都把该地址视为独占资源，销毁时就会出错。",
    "先默认构造 b 再写 b = a，比较复制赋值和复制构造的时机。",
    "复制笔记后只修改副本。",
    String.raw`#include <iostream>
#include <string>

struct Note {
    std::string text;
};

int main() {
    Note a{"cat"};
    auto& b = a;
    b.text[0] = 'b';
    std::cout << a.text << ' ' << b.text << '\n';
    return 0;
}`,
    ["auto& b","auto b"],
    [["","cat bat"]],
    "auto& b = a 会创建独立对象吗？", ["会深拷贝全部内容","只复制字符串","不会"], 2,
    "引用和原名称访问的是同一对象。",
  ),
  lesson(
    "cpp", "右值引用与 std::move", 17,
    "std::move 把表达式转换成可供移动重载匹配的值类别。真正的资源转移取决于接下来调用的构造或赋值函数。具名右值引用变量作为表达式仍是左值。",
    "这里两个重载只打印标记，用来观察选择过程。第一次直接传递 s 选择 const 引用，第二次显式允许移动会优先选择右值引用。",
    "很多标准库对象移动后仍有效但值未指定，不能一概假设为空。对 const 值调用 move 也可能只能复制。",
    "把 s 改成 const，对比第二次调用的重载。再引入一个真正移动字符串的构造函数。",
    "让第二次调用匹配右值引用重载。",
    `#include <iostream>
#include <string>
#include <utility>

void accept(const std::string&) { std::cout << 'L'; }
void accept(std::string&&) { std::cout << 'R'; }

int main() {
    std::string s = "book";
    accept(s);
    accept((s));
    return 0;
}`,
    ["accept((s));","accept(std::move(s));"],
    [["","LR"]],
    "哪一步实际转移字符串资源？", ["写出 std::move 就一定转移","需要执行相应的移动操作","右值引用声明本身"], 1,
    "本例重载只打印标记，类型转换本身不会搬运字符串。",
  ),
  lesson(
    "cpp", "零法则、五法则与资源包装", 18,
    "优先让标准库成员负责资源，这就是零法则。若类直接拥有底层资源且必须自定义析构、复制或移动操作，就要同时审视析构、两种复制与两种移动。",
    "vector 管理内存，复制时复制元素，销毁时回收空间。包装类只要表达业务逻辑，就能沿用成员带来的资源行为。",
    "用户声明析构函数会影响隐式移动操作的生成。自定义移动时只有确实不抛异常才标注 noexcept。",
    "把 vector 替换成 unique_ptr，检查默认复制操作为何不再可用。",
    "让新增项写入副本，原清单维持两项。",
    String.raw`#include <iostream>
#include <vector>

struct Shelf {
    std::vector<int> ids;
};

int main() {
    Shelf a{{2, 4}};
    Shelf b = a;
    a.ids.push_back(8);
    std::cout << a.ids.size() << ' ' << b.ids.size() << '\n';
    return 0;
}`,
    ["a.ids.push_back","b.ids.push_back"],
    [["","2 3"]],
    "这里谁负责释放元素缓冲区？", ["vector 成员","调用 main 的人","必须手写 Shelf 析构函数"], 0,
    "成员的析构自动执行，包装类无须重复释放。",
  ),
])

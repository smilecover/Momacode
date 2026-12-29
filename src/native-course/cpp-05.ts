import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(5, "继承与动态多态", "区分覆盖、切片和组合", [
  lesson(
    "cpp", "继承、虚函数与 override", 15,
    "公开继承表达一种可替换关系。通过基类引用调用 virtual 函数时，会根据实际对象类型选择最终覆盖版本。override 让编译器检查签名是否真的覆盖。",
    "参数的静态类型是 Plan，实际对象是 Student。通过引用按虚函数分派后，应使用学生价格。",
    "遗漏 const 可能让派生类方法变成另一个重载，加上 override 能及时发现。",
    "故意移除子类方法末尾的 const，观察编译器指向的签名差异。",
    "给学生方案提供半价实现，保留基类的原价。",
    String.raw`#include <iostream>

struct Plan {
    virtual int price() const { return 20; }
    virtual ~Plan() = default;
};

struct Student : Plan {
    int price() const override { return 15; }
};

int quote(const Plan& p) { return p.price(); }

int main() {
    Plan base;
    Student student;
    std::cout << quote(base) << ' ' << quote(student) << '\n';
    return 0;
}`,
    ["15","10"],
    [["","20 10"]],
    "决定虚函数实际版本的是谁？", ["引用名","函数返回类型","对象的动态类型"], 2,
    "对基类引用进行虚调用时会考虑派生实现。",
  ),
  lesson(
    "cpp", "对象切片与接口传递", 15,
    "把派生对象按值复制到基类对象时，只有基类子对象被保留。新对象的动态类型就是基类，派生类额外的数据与行为不再参与。",
    "让函数接收 const Base&，就可以借用现有派生对象。引用不复制对象，虚函数仍能访问派生实现。",
    "即使虚函数声明完全正确，按值传参也会先产生切片。",
    "试着用 std::vector<Base> 存储派生对象，再对比存放智能指针的版本。",
    "修复函数签名，输出派生类提供的字母。",
    `#include <iostream>

struct Base {
    virtual char tag() const { return 'B'; }
    virtual ~Base() = default;
};
struct Child : Base {
    char tag() const override { return 'C'; }
};
void print(Base value) {
    std::cout << value.tag();
}

int main() {
    Child c;
    print(c);
    return 0;
}`,
    ["Base value","const Base& value"],
    [["","C"]],
    "按值接收 Base 时产生了什么？", ["一个新的基类对象","指向 Child 的引用","编译器自动保存派生部分"], 0,
    "复制只构造了 Base，无法保留原对象的动态类型。",
  ),
  lesson(
    "cpp", "抽象类与虚析构", 17,
    "含纯虚函数而尚未实现所有必要覆盖的类是抽象类。接口用 = 0 要求具体类型提供实现。若要通过基类指针销毁派生对象，通常应提供公有虚析构函数。",
    "unique_ptr<Shape> 拥有具体的 Square。释放时先执行派生析构，再执行基类析构。打印标记能直接观察顺序。",
    "不要尝试通过缺少虚析构的普通基类指针删除派生对象，这会导致未定义行为。",
    "删除 Square 的 area 覆盖但保留创建语句，观察抽象类型的诊断。",
    "边长为 4 的正方形返回面积，保留析构标记。",
    `#include <iostream>
#include <memory>

struct Shape {
    virtual int area() const = 0;
    virtual ~Shape() { std::cout << 'B'; }
};
struct Square : Shape {
    int area() const override { return 4 + 4; }
    ~Square() override { std::cout << 'D'; }
};

int main() {
    std::unique_ptr<Shape> p = std::make_unique<Square>();
    std::cout << p->area();
    return 0;
}`,
    ["4 + 4","4 * 4"],
    [["","16DB"]],
    "正常销毁的顺序是什么？", ["派生类再到基类","基类再到派生类","只执行基类"], 0,
    "派生对象先完成自身清理，之后销毁构成它的基类子对象。",
  ),
  lesson(
    "cpp", "组合与可替换策略", 15,
    "当两个类型的关系是拥有或使用时，可以把一个对象放到另一个对象内部。这里订单拥有折扣规则，规则作为构造数据传入，避免为每种折扣增加派生类。",
    "把计算放进策略对象，订单负责选择何时应用策略。输入 80 时，原价的 80% 为实际支付额，折扣额是另一项数据。",
    "整数除法会截断，先做除法可能让百分比变成零。金额的舍入策略要提前约定。",
    "引入满减规则，讨论编译期模板参数与运行时多态分别适合什么场景。",
    "订单总价为 200，读取 0 到 100 的支付比例并调用策略。",
    String.raw`#include <iostream>

struct Percent {
    int rate;
    int apply(int n) const { return n * rate / 100; }
};
struct Order {
    int total;
    Percent policy;
    int due() const { return total; }
};

int main() {
    int rate{};
    if (!(std::cin >> rate) || rate < 0 || rate > 100) return 1;
    Order order{200, {rate}};
    std::cout << order.due() << '\n';
    return 0;
}`,
    ["n total;","n policy.apply(total);"],
    [["80","160"],["0","0"],["100","200"]],
    "改变折扣规则最适合改哪里？", ["策略对象","标准输入流","基类析构函数"], 0,
    "折扣公式由策略负责，订单保留自己的业务流程。",
  ),
])

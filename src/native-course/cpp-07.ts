import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(7, "算法、Lambda 与 ranges", "把筛选、排序和聚合组合起来", [
  lesson(
    "cpp", "Lambda 捕获与筛选", 15,
    "Lambda 定义一个能携带环境的可调用对象。按值捕获会记住创建时的值，按引用捕获则在调用时访问外部变量。",
    "std::count_if 通过半开区间遍历元素，每个元素都交给谓词判断。输入 3 时，3、5、7 都应被计入。",
    "按引用捕获不会延长外部对象寿命。异步或返回闭包时尤其要核对这一点。",
    "创建捕获对象后修改门槛，再比较 [limit] 与 [&limit] 的输出。",
    "统计不低于输入门槛的元素数量。",
    `#include <iostream>
#include <algorithm>
#include <vector>

int main() {
    int limit{};
    if (!(std::cin >> limit)) return 1;
    std::vector<int> v = {1, 3, 5, 7};
    auto keep = [limit](int x) { return x > limit; };
    std::cout << std::count_if(v.begin(), v.end(), keep);
    return 0;
}`,
    [" > limit"," >= limit"],
    [["3","3"],["8","0"],["1","4"]],
    "[limit] 默认捕获哪份值？", ["最后一次调用的结果","创建闭包时的副本","指向外部变量的引用"], 1,
    "按值捕获把值存进闭包对象。",
  ),
  lesson(
    "cpp", "稳定排序与严格弱序", 16,
    "比较器应在左元素严格排在右元素前面时返回 true。任何元素都不能排在自己之前，因此不能用 >= 充当降序比较器。",
    "stable_sort 在比较器认为两个元素等价时保留原始先后。排序前 A 比 C 更早出现，同分后 A 仍要在 C 前。",
    "给同分项额外加姓名次序会改变原先的等价关系。先决定业务需要哪种并列规则。",
    "打乱三个原始元素的顺序并再次稳定排序，观察并列项的次序。",
    "按分数降序排列，同分保留输入顺序。",
    `#include <iostream>
#include <algorithm>
#include <vector>

struct Entry { char id; int score; };

int main() {
    std::vector<Entry> v{{'A', 8}, {'B', 9}, {'C', 8}};
    std::stable_sort(v.begin(), v.end(), [](const Entry& a, const Entry& b) {
        return a.score < b.score;
    });
    for (const auto& e : v) std::cout << e.id;
    return 0;
}`,
    ["< b.score","> b.score"],
    [["","BAC"]],
    "对相同元素比较时应该返回什么？", ["false","true","按地址随机决定"], 0,
    "严格弱序要求不可自反。",
  ),
  lesson(
    "cpp", "累加器类型与算法复杂度", 15,
    "accumulate 从初值开始按顺序处理区间。初值的类型决定累加器类型，即使序列是 double，初值为整数也可能在每一步丢弃小数。",
    "0.5、1.5 和 2.5 用整数累加会在每次更新后截断。用 0.0 作为初值能保留小数。整个过程遍历一次，时间复杂度为 O(n)。",
    "最后把结果存进 double 无法补回每一步丢失的精度。",
    "传入自定义二元函数，计算各元素平方之和，再验证空区间返回初值。",
    "修正累加初值，输出三个数的和。",
    `#include <iostream>
#include <numeric>
#include <vector>

int main() {
    std::vector<double> v = {0.5, 1.5, 2.5};
    auto sum = std::accumulate(v.begin(), v.end(), 0);
    std::cout << sum;
    return 0;
}`,
    ["0);","0.0);"],
    [["","4.5"]],
    "累加器类型主要由谁决定？", ["最后的输出流","初值","容器长度"], 1,
    "模板根据第三个参数推导累加器的类型。",
  ),
  lesson(
    "cpp", "惰性视图与管道", 17,
    "C++20 的 views::filter 选择元素，views::transform 改变读到的值。管道运算把两者连接成一个可遍历视图，通常无需创建中间容器。",
    "只在遍历时才取出符合条件的元素并平方。这里先保留偶数 2、4、6，再得到 4、16、36。重复遍历可能重复执行计算。",
    "视图可能借用容器。源容器销毁或迭代器失效时不能继续使用原视图。",
    "把 take(2) 放在筛选前和筛选后，比较两个管道实际消费的元素。",
    "逐行输出偶数的平方。",
    String.raw`#include <iostream>
#include <ranges>
#include <vector>

int main() {
    std::vector<int> v = {1, 2, 3, 4, 5, 6};
    auto values = v
        | std::views::filter([](int x) { return x % 2 == 1; })
        | std::views::transform([](int x) { return x * x; });
    for (int n : values) std::cout << n << '\n';
    return 0;
}`,
    ["1;","0;"],
    [["","4\n16\n36"]],
    "视图通常什么时候计算转换结果？", ["定义源文件时","容器析构后","遍历读取时"], 2,
    "转换视图把计算推迟到访问相应元素时。",
  ),
])

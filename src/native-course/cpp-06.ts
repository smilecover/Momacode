import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(6, "标准容器与迭代器", "选对数据结构，追踪元素有效期", [
  lesson(
    "cpp", "vector、容量与迭代器失效", 16,
    "vector 连续存储元素，size 表示已构造的元素数，capacity 表示当前缓冲区能容纳的元素数。reserve 只预留空间，resize 会改变逻辑长度。",
    "依次读入数字并 push_back。超出容量时，重新分配会使指向原有元素的迭代器、指针和引用全部失效，应重新获取。",
    "调用 reserve(8) 后若 size 仍为 0，访问 v[0] 仍然越界。",
    "先保存一个下标，再追加大量元素。扩容后通过下标重新访问并解释其前提。",
    "输出实际读入的元素数量，输入为空时输出 0。",
    String.raw`#include <iostream>
#include <vector>

int main() {
    std::vector<int> v;
    v.reserve(8);
    int x{};
    while (std::cin >> x) v.push_back(x);
    std::cout << v.capacity() << '\n';
    return 0;
}`,
    ["capacity","size"],
    [["1 2 3","3"],["","0"]],
    "reserve 能保证什么？", ["容量至少达到请求值","新增指定数量的元素","永不发生扩容"], 0,
    "容量决定预留的空间，size 仍由插入、删除或调整大小决定。",
  ),
  lesson(
    "cpp", "array、span 与范围循环", 15,
    "array 将固定长度作为类型的一部分。span 以连续范围的形式借用数据，能统一处理数组或 vector。只读求和使用 span<const int>。",
    "subspan 接收起始下标和元素数量。把窗口切到中间两项，范围 for 只遍历得到的视图，不用复制底层元素。",
    "span 不延长所有者的生命周期。切片之前应确认起点与长度都在允许范围内。",
    "改成可写的 span<int>，用 auto& 遍历并给每项加一，再查看原数组。",
    "累加中间两项 3 和 5，保持数组本身不变。",
    String.raw`#include <iostream>
#include <array>
#include <span>

int sum(std::span<const int> values) {
    int total = 0;
    for (int x : values) total += x;
    return total;
}

int main() {
    std::array<int, 4> a = {1, 3, 5, 7};
    std::span<const int> view{a};
    std::cout << sum(view.subspan(0, 2)) << '\n';
    return 0;
}`,
    ["0, 2","1, 2"],
    [["","8"]],
    "创建 span 会复制数组元素吗？", ["不会","每次都复制","仅在数组非空时复制"], 0,
    "视图描述范围，数据仍保存在原容器里。",
  ),
  lesson(
    "cpp", "deque 与滑动窗口", 15,
    "deque 在两端插入和删除都很方便。只保留最近三个读数时，新值放入尾部，超过限制便移除最早的那一项。",
    "输入 1、2、3、4 后应只保留 2、3、4。每次插入后恢复长度不超过三的约束，整个过程只用固定数量的元素。",
    "front 和 pop_front 都要求容器非空。pop_front 本身不会返回被删掉的值。",
    "额外维护窗口总和，移除最旧值前先把它从总和中减掉。",
    "输出最近三项里最早的一项，无数据输出 empty。",
    `#include <iostream>
#include <deque>

int main() {
    std::deque<int> q;
    int n{};
    while (std::cin >> n) {
        q.push_back(n);
        if (q.size() > 3) q.pop_back();
    }
    if (q.empty()) std::cout << "empty";
    else std::cout << q.front();
    return 0;
}`,
    ["pop_back","pop_front"],
    [["1 2 3 4","2"],["5 7","5"],["","empty"]],
    "为何从前端出队？", ["前端是最早进入的元素","容器只能从前端删除","元素始终有序"], 0,
    "尾部插入使相对时间顺序与队列顺序一致。",
  ),
  lesson(
    "cpp", "map、哈希表与结构化绑定", 16,
    "map 按键的比较顺序遍历，查找和插入通常需要对数次比较。unordered_map 依赖哈希，查找平均常数时间，遍历顺序不作排序保证。",
    "++counts[word] 遇到新键会先创建初值为零的整数，再增加计数。const auto& [word, n] 把键和值分别命名而不复制记录。",
    "只查询时用 find 或 contains。下标访问可能插入一个本来不存在的键。",
    "换成 unordered_map 比较遍历顺序，再用 set 只保留唯一单词。",
    "按键升序输出单词与出现次数，每个单词一行。",
    String.raw`#include <iostream>
#include <map>
#include <string>

int main() {
    std::map<std::string, int> counts;
    std::string word;
    while (std::cin >> word) counts[word] = 1;
    for (const auto& [key, n] : counts)
        std::cout << key << ' ' << n << '\n';
    return 0;
}`,
    ["counts[word] = 1;","++counts[word];"],
    [["b a b","a 1\nb 2"],["cat cat","cat 2"],["",""]],
    "需要确定的键顺序应优先选谁？", ["std::unordered_map","std::map","std::queue"], 1,
    "map 按比较规则组织键，可以直接有序遍历。",
  ),
])

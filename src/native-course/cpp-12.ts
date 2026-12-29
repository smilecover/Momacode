import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(12, "实战 · 任务调度器", "解析、稳定排序与时间预算", [
  lesson(
    "cpp", "定义任务并验证一行", 16,
    "每行由单词名称、1 到 5 的优先级、1 到 120 的分钟数组成。用值类型 Task 持有三项数据。解析失败返回 nullopt，让调用者决定如何报告。",
    "为每一行单独建立 istringstream，避免坏行影响后续提取。读到三个字段后再尝试读第四项，成功意味着存在多余的非空白内容。",
    "不要把单纯读到三项当成整行合法。末尾带字母的分钟数可能只读出整数前缀。",
    "输入带制表符、负时长和多余字段的文本，检查哪些被接受。",
    "允许最高优先级 5，验证完整记录。",
    `#include <iostream>
#include <optional>
#include <sstream>
#include <string>

struct Task {
    std::string name;
    int priority = 0;
    int minutes = 0;
};

std::optional<Task> parse(const std::string& line) {
    std::istringstream row{line};
    Task t;
    std::string extra;
    if (!(row >> t.name >> t.priority >> t.minutes) || row >> extra)
        return std::nullopt;
    if (t.priority < 1 || t.priority >= 5 || t.minutes < 1 || t.minutes > 120)
        return std::nullopt;
    return t;
}

int main() {
    std::string line;
    std::getline(std::cin, line);
    if (auto t = parse(line)) std::cout << t->name;
    else std::cout << "invalid";
    return 0;
}`,
    [">= 5","> 5"],
    [["read 5 20","read"],["read 2 30x","invalid"],["a 6 7","invalid"],["x 1 0","invalid"]],
    "为什么额外读取 extra？", ["拒绝剩余非空内容","获取优先级","跳过下一行"], 0,
    "每行独立成流，多出来的词意味着格式不符。",
  ),
  lesson(
    "cpp", "稳定的优先级队列顺序", 16,
    "把等待中的任务装入 vector。调度时一次性按优先级降序整理，优先级相同则按到达顺序处理。这里用稳定排序保留相同优先级的内部顺序。",
    "比较器只比较优先级。若用名字作第二关键字，即使使用稳定排序也会改变同分任务的到达次序。",
    "本例是批处理。任务不断进入时可以考虑 priority_queue，并将递增序号显式编码进比较规则。",
    "新增同优先级且名字字典序更小的任务，确认它排在同组末尾。",
    "让高优先级任务靠前，同分保留 Z 在 A 前。",
    String.raw`#include <iostream>
#include <algorithm>
#include <string>
#include <vector>

struct Task {
    std::string name;
    int priority = 0;
    int minutes = 0;
};

void rank_tasks(std::vector<Task>& tasks) {
    std::stable_sort(tasks.begin(), tasks.end(),
        [](const Task& a, const Task& b) {
            return a.priority < b.priority;
        });
}

int main() {
    std::vector<Task> tasks{{"Z", 3, 10}, {"B", 5, 5}, {"A", 3, 8}};
    rank_tasks(tasks);
    for (const auto& t : tasks) std::cout << t.name << '\n';
    return 0;
}`,
    ["< b.priority","> b.priority"],
    [["","B\nZ\nA"]],
    "若 C 与 D 同分，哪一个先执行？", ["先到达的任务","字母较小的任务","分钟较短的任务"], 0,
    "同分时比较器把两项视为等价，稳定排序保留相对次序。",
  ),
  lesson(
    "cpp", "按预算选择任务", 17,
    "依次考虑排好序的任务。任务放得下就执行并扣减预算，放不下就跳过。每轮之后预算都应非负，已执行时长与剩余量之和保持不变。",
    "预算为 30 时，第一个任务需要 40 分钟，后面两个分别需要 20 和 10 分钟。此处跳过不合适的一项就能继续选择后续任务。",
    "按优先级贪心执行符合当前规则，但未必能让完成任务数或总收益最大。",
    "设计一组数据，让一个高优先级任务阻止三个低优先级任务。讨论若要最大化收益应如何定义状态。",
    "修复遇到超时长任务就停止的问题。输入非负预算。",
    String.raw`#include <iostream>
#include <string>
#include <vector>

struct Task {
    std::string name;
    int priority = 0;
    int minutes = 0;
};

void schedule(const std::vector<Task>& tasks, int budget) {
    for (const auto& t : tasks) {
        if (t.minutes > budget) break;
        std::cout << t.name << '\n';
        budget -= t.minutes;
    }
    std::cout << "left " << budget;
}

int main() {
    int minutes = 0;
    if (!(std::cin >> minutes) || minutes < 0) return 1;
    schedule({{"A", 5, 40}, {"B", 4, 20}, {"C", 1, 10}}, minutes);
    return 0;
}`,
    ["break;","continue;"],
    [["30","B\nC\nleft 0"],["10","C\nleft 0"],["8","left 8"],["60","A\nB\nleft 0"]],
    "预算不足时为什么不能直接退出？", ["所有任务都按时长排序","需要把预算改为负数","后面的任务可能更短"], 2,
    "排序依据是优先级，后续任务仍可能放得下。",
  ),
  lesson(
    "cpp", "整合命令行程序与回归测试", 22,
    "每行输入一个任务，总预算固定为 60 分钟。先完整解析并收集，遇到首个坏行仅报告行号。全部合法后排序并输出选中的名称，每行一个，末行列出剩余分钟。",
    "把验证、排序、调度拆开后，改动业务规则时可以分别测试。先试空输入和错误行，再用同分任务及恰好用尽时间的组合验证完整链路。",
    "先输出部分结果再检查后续输入，会让用户拿到不完整的计划。验证只处理数据，输出放在成功路径最后。",
    "保存为 main.cpp，用 clang++ -std=c++20 main.cpp -o plan 编译。把预算改为可选参数，再给调度接口传 ostream& 以便隔离测试。",
    "调用已有排序函数，确保总预算优先分给高优先级任务。",
    String.raw`#include <iostream>
#include <algorithm>
#include <optional>
#include <sstream>
#include <string>
#include <vector>

struct Task {
    std::string name;
    int priority = 0;
    int minutes = 0;
};

std::optional<Task> parse(const std::string& line) {
    std::istringstream row{line};
    Task t;
    std::string extra;
    if (!(row >> t.name >> t.priority >> t.minutes) || row >> extra)
        return std::nullopt;
    if (t.priority < 1 || t.priority > 5 || t.minutes < 1 || t.minutes > 120)
        return std::nullopt;
    return t;
}

void rank_tasks(std::vector<Task>& tasks) {
    std::stable_sort(tasks.begin(), tasks.end(),
        [](const Task& a, const Task& b) {
            return a.priority > b.priority;
        });
}

void schedule(const std::vector<Task>& tasks, int budget) {
    for (const auto& t : tasks) {
        if (t.minutes > budget) continue;
        std::cout << t.name << '\n';
        budget -= t.minutes;
    }
    std::cout << "left " << budget;
}

int main() {
    std::vector<Task> tasks;
    std::string line;
    while (std::getline(std::cin, line)) {
        auto t = parse(line);
        if (!t) {
            std::cout << "error " << tasks.size() + 1;
            return 0;
        }
        tasks.push_back(*t);
    }
    if (std::cin.bad()) return 1;
    // TODO: order tasks
    schedule(tasks, 60);
    return 0;
}`,
    ["// TODO: order tasks","rank_tasks(tasks);"],
    [["low 1 40\nhigh 5 35\nmid 3 25","high\nmid\nleft 0"],["Z 2 30\nA 2 30","Z\nA\nleft 0"],["Z 4 90\nB 3 5","B\nleft 55"],["A 2 3\nbad","error 2"],["","left 60"]],
    "为什么先收集全部合法任务才调度？", ["避免半份报告并统一排序","让每行的内存自动减少","保证输入天然有序"], 0,
    "后续任务可能优先级更高或格式无效，只有读完才能决定结果。",
  ),
])

import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(4, '集合与错误处理', '处理文本、索引、统计和失败', [
  lesson(
    'Vec 与容量管理', 12,
    'Vec<T> 把同类型元素连续存放。len 统计已经初始化的元素，capacity 表示当前分配可容纳的数量。with_capacity 预留空间，初始长度依然为 0。',
    'push 追加元素，超过容量时可能重新分配内存。若一边保留元素引用一边 push，之后还要使用旧引用，编译器会拒绝潜在的失效访问。',
    '预留容量不能让 v[0] 在空向量上变成合法操作。先填入元素，或使用 resize 创建需要的长度。',
    '打印每次 push 后的 len 和 capacity。不同分配器和版本可能给出不同扩容序列，别把某个倍率写进逻辑。',
    `fn filled(n: usize) -> Vec<i32> {
    let mut v = Vec::with_capacity(n);
    v.push(0);
    v
}`,
    ['v.push(0);', 'v.resize(n, 0);'],
    '返回恰好 n 个零，兼容 n 等于 0。',
    [['filled(3)', 'vec![0, 0, 0]'], ['filled(0)', 'Vec::<i32>::new()']],
    'Vec::<u8>::with_capacity(10) 的初始长度是多少？',
    ['10', '0', '取决于分配器'], 1,
    'capacity 描述预留空间，len 只统计当前元素。',
  ),
  lesson(
    'UTF-8、字符与字节', 14,
    'String 保存合法 UTF-8，len 返回字节数。中文“海”占三个 UTF-8 字节。chars 迭代 Unicode 标量值，bytes 迭代字节，两者适合不同问题。',
    '字符串区间使用字节下标，端点必须落在字符边界。get 返回 Option，在端点无效时给出 None。需要按标量取前几项时，可把 chars 与 take、collect 连用。',
    '一个可见字形可能由多个标量组成。涉及组合重音或表情序列时，chars 的数量可能与用户看到的字数不同。',
    '比较 "海A" 的 len、chars().count() 和 get(..1)，再用 get(..3) 找到第一个合法边界。',
    `fn prefix(text: &str, n: usize) -> String {
    text.get(..n).unwrap_or("").to_string()
}`,
    ['text.get(..n).unwrap_or("").to_string()', 'text.chars().take(n).collect()'],
    '按 Unicode 标量值取前 n 项，输入较短时保留全部。',
    [['prefix("海风A", 2)', '"海风"'], ['prefix("Hi", 8)', '"Hi"'], ['prefix("书", 0)', '""']],
    '字符串 "海A" 的 len() 返回几？',
    ['2', '3', '4'], 2,
    '“海”编码为三个字节，ASCII 字母 A 占一个。',
  ),
  lesson(
    'HashMap 的 Entry 接口', 13,
    'HashMap 用键查找值。插入已有键可能覆盖旧值。entry 把查找结果表示为已占用或空缺的条目，方便在同一位置读取和更新。',
    'or_insert(0) 在缺失时插入零，然后返回可变引用。通过 * 解引用再累加，首次出现得到 1，后续出现会继续更新同一个计数。',
    '普通 HashMap 没有固定的遍历顺序。若展示需要稳定顺序，可排序键或改用 BTreeMap。',
    '把键换成借来的 &str，思考为什么本例能借用输入。如果要把表返回给调用者，签名需要表达怎样的关系？',
    `use std::collections::HashMap;

fn times(words: &[&str], key: &str) -> usize {
    let mut counts = HashMap::new();
    for &word in words {
        counts.insert(word, 1);
    }
    counts.get(key).copied().unwrap_or(0)
}`,
    ['counts.insert(word, 1);', '*counts.entry(word).or_insert(0) += 1;'],
    '统计每个词出现次数，不覆盖已有累计值。',
    [['times(&["海", "风", "海"], "海")', '2'], ['times(&[], "书")', '0']],
    'or_insert 返回的是什么？',
    ['值的可变引用', '只读键', '整个映射表'], 0,
    '不论条目原先是否存在，都会得到可修改该值的引用。',
  ),
  lesson(
    'Result 与错误传播', 14,
    'Result<T, E> 带有成功值 Ok 或错误 Err。parse::<u32>() 可能因为负数、非数字或范围溢出失败。调用方需要决定如何处理这些情况。',
    '对 Result 写 ? 会取出成功值，错误则提前返回，并可借助 From 完成兼容错误类型的转换。这里用 map_err 把底层解析错误统一映射成业务提示。',
    'unwrap 会在 Err 上 panic。表单输错属于可预期情况，应作为 Result 交给调用方处理。',
    '移除 map_err，直接对 parse 使用 ?。观察编译器指出缺少的转换，再让函数直接返回 ParseIntError。',
    `fn quantity(text: &str) -> Result<u32, &'static str> {
    let n = text.trim().parse::<u32>()
        .map_err(|_| "格式错误") .unwrap_or(0);
    Ok(n)
}`,
    [' .unwrap_or(0)', '?'],
    '用 ? 传播解析失败，让合法 0 保留为 Ok(0)。',
    [['quantity("bad")', 'Err("格式错误")'], ['quantity(" 0 ")', 'Ok(0)'], ['quantity("-2")', 'Err("格式错误")']],
    '? 遇到 Err 会做什么？',
    ['重试', '从当前函数提前返回兼容的错误', '忽略错误'], 1,
    '错误沿当前返回路径传播，成功时才能继续使用解包值。',
  ),
  lesson(
    '为领域定义错误枚举', 15,
    '当调用方需要根据原因采取不同动作时，用枚举表达错误类别，比解析一段错误文字更稳定。错误变体还能携带当时的请求数量和容量。',
    'derive(Debug, PartialEq) 分别支持调试打印和相等比较。用 assert_eq! 可以直接验证结果中的错误变体及其字段。面向用户展示时再用 Display 组织说明。',
    '把所有错误压成同一个字符串会丢失可处理的信息。错误越靠近产生位置，越容易附加必要上下文。',
    '为错误类型实现 Display 与 std::error::Error，思考内部字段应该如何转换成面向读者的提示。',
    `#[derive(Debug, PartialEq)]
enum Fault { Empty, Full { left: u32 } }

fn reserve(n: u32, left: u32) -> Result<u32, Fault> {
    if n == 0 { return Err(Fault::Empty); }
    if n > left { return Err(Fault::Empty); }
    Ok(left - n)
}`,
    [`Fault::Empty); }
    Ok`, `Fault::Full { left }); }
    Ok`],
    '超额时返回带剩余量的 Full，零张仍返回 Empty。',
    [['reserve(4, 2)', 'Err(Fault::Full { left: 2 })'], ['reserve(0, 2)', 'Err(Fault::Empty)'], ['reserve(2, 2)', 'Ok(0)']],
    '给错误枚举派生 PartialEq 最直接的作用是？',
    ['打印日志', '自动重试', '比较错误值'], 2,
    'PartialEq 提供相等性比较，使测试能直接核对具体变体和数据。',
  ),
  lesson(
    '批量解析与失败策略', 15,
    '迭代器可以产生一串 Result。collect 的目标如果是 Result<Vec<_>, _>，就会在首次遇到错误时停止，并返回该错误。所有项都成功时才得到完整向量。',
    'filter_map 配合 ok() 会丢弃失败项，适合明确允许跳过脏数据的场景。此处批次必须完整，不能默默少收一条记录。',
    'panic 用于难以继续的状态或程序契约被破坏。可预期的解析失败应该保留在类型中，由上层决定是否重试。',
    '试试 enumerate 给错误附加从 1 开始的行号，再将目标改成 Vec<Result<_,_>>，对比两种收集策略会保留多少错误。',
    `fn parse_all(rows: &[&str]) -> Result<Vec<u32>, &'static str> {
    Ok(rows.iter().filter_map(|s| s.parse().ok()).collect())
}`,
    ['Ok(rows.iter().filter_map(|s| s.parse().ok()).collect())', 'rows.iter().map(|s| s.parse().map_err(|_| "无效行")).collect()'],
    '只要有一行不合法，整批返回 Err("无效行")。',
    [['parse_all(&["2", "x", "5"])', 'Err("无效行")'], ['parse_all(&["1", "3"])', 'Ok(vec![1, 3])'], ['parse_all(&[])', 'Ok(vec![])']],
    '哪种类型能保留每一行自己的成功或失败？',
    ['Vec<Result<T, E>>', 'Result<Vec<T>, E>', 'Vec<T>'], 0,
    '把 Result 放在每个元素的位置，就可以保留逐项结果。',
  ),
])

import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(10, 'Cargo 与工程实践', '组织模块、依赖、测试和文件读写', [
  lesson(
    '包、crate 与模块路径', 14,
    'Cargo 包由 Cargo.toml 描述，可以同时提供库和多个二进制目标。crate 是编译单元。src/lib.rs 通常是库的根，src/main.rs 是默认二进制的根，mod 在 crate 内组织模块。',
    'crate:: 从当前 crate 的根出发，self 从当前模块出发，super 指向父模块。子模块里默认私有的函数不能直接被父模块调用。pub(crate) 只在当前 crate 内开放。',
    '给函数加 pub 不会自动开放父模块的所有路径。设计库接口时要同时检查模块路径与成员可见性。',
    '在 Cargo 项目里把 pricing 提取到 src/pricing.rs，保留根文件中的 mod pricing，再用 cargo check 验证。练习区使用内联模块以保持单文件可运行。',
    `mod pricing {
    fn price(n: u32) -> u32 { 12 * n }
}
fn total(n: u32) -> u32 {
    crate::pricing::price(n)
}`,
    ['fn price', 'pub(crate) fn price'],
    '只在当前 crate 内开放 price，使上层模块能够调用它。',
    [['total(3)', '36'], ['total(0)', '0']],
    '哪个路径从当前 crate 的根开始？',
    ['super::', 'crate::', 'self::'], 1,
    'crate:: 提供从当前编译单元根模块出发的路径。',
  ),
  lesson(
    '依赖、工作空间与功能开关', 15,
    '在 Cargo.toml 的 [dependencies] 中声明普通依赖，[dev-dependencies] 用于测试等开发场景。Cargo.lock 记录解析出的具体版本。工作空间通过 [workspace] 和 members 管理多个包，通常共享锁文件和构建目录。',
    '在 [features] 中定义 extra = []，用 cargo test --features extra 选择功能。cfg! 生成布尔值，两边仍要通过类型检查。#[cfg(...)] 会在相应配置下决定代码项是否存在。',
    '本课单文件编译不会自动下载依赖或读取项目的 features。这里把开关作为参数传给核心逻辑，测试默认和开启两条路径。',
    '在本地新建一个库和一个二进制包，用 path 依赖连接它们。把开关接到 cfg!(feature = "extra")，分别执行 cargo test --workspace 和开启功能的测试。',
    `fn limit(extra: bool) -> usize {
    if extra { 30 } else { 30 }
}
fn configured() -> usize {
    limit(cfg!(feature = "extra"))
}`,
    ['    if extra { 30 } else { 30 }', '    if extra { 30 } else { 20 }'],
    '默认配置返回 20，开启 extra 后返回 30。单文件环境默认关闭该功能。',
    [['configured()', '20'], ['limit(true)', '30'], ['limit(false)', '20']],
    '哪种写法会按配置决定是否保留某个函数？',
    ['#[cfg(...)]', 'cfg!(...)', 'Cargo.lock'], 0,
    'cfg 属性可以在编译时排除对应的函数，cfg! 宏只产生布尔值。',
  ),
  lesson(
    '单元测试与文档测试', 14,
    '用 #[test] 标记无参数测试函数。#[cfg(test)] 模块只在测试配置下参与编译，通过 use super::* 可访问上层的内部函数。assert_eq! 会在失败时打印两侧的调试值。',
    '集成测试通常放在 tests 目录，从外部通过公开接口调用库。库的 /// 文档注释还可嵌入示例代码，用 cargo test --doc 检查示例是否与实现同步。',
    '只测普通输入很容易漏掉刚好满员的边界。先列出小于、等于、大于三组数据，再补空请求。',
    '在 tests 模块中增加拒绝空请求的测试。用 cargo test exact 只运行名称含 exact 的测试，再运行全量测试。',
    `fn fits(n: usize, left: usize) -> bool {
    n > 0 && n < left
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exact() { assert!(fits(2, 2)); }
}`,
    ['n < left', 'n <= left'],
    '修复刚好满员时的判断，保留已有测试，通过内置边界用例。',
    [['fits(2, 2)', 'true'], ['fits(0, 8)', 'false'], ['fits(3, 2)', 'false']],
    'tests 目录中的集成测试通常依赖什么？',
    ['仅私有函数', '内部变量名', '库的公开接口'], 2,
    '集成测试以库的使用者身份验证公开行为。',
  ),
  lesson(
    '文件、缓冲与逐行读取', 16,
    '标准库 File::open 返回 Result<File>，可以用 BufReader::new 包住文件来减少频繁的小读取。让函数接受 impl BufRead，同一段逻辑也能处理标准输入锁和内存中的字节切片。',
    'lines 产生逐行的 io::Result<String>。在循环里使用 ? 保留真实 I/O 错误，trim 后检查是否为空。测试用内存输入，避免依赖具体目录与磁盘文件。',
    '直接使用 flatten 丢弃每行 Result 会让读取失败悄悄消失。字符串逐行读取还要求字节能够解码成 UTF-8。',
    '在本地 Cargo 项目用 BufReader::new(File::open("notes.txt")?) 调用同一函数，再增加一行带空格的文本。',
    `use std::io::{self, BufRead};
fn nonempty(input: impl BufRead) -> io::Result<usize> {
    let mut n = 0;
    for line in input.lines() {
        let value = line?;
        if !value.is_empty() { n += 1; }
    }
    Ok(n)
}`,
    ['is_empty()', 'trim().is_empty()'],
    '忽略只含空白的行，其余行计数，并保留解码错误。',
    [['nonempty("A\\n  \\nB".as_bytes()).unwrap()', '2'], ['nonempty("".as_bytes()).unwrap()', '0'], ['nonempty(&[255u8][..]).is_err()', 'true']],
    '为什么参数选择 impl BufRead？',
    ['读取永远不会失败', '让不同缓冲输入复用相同逻辑', '自动创建输入文件'], 1,
    '依赖读取能力可以在生产时读文件、测试时读内存。',
  ),
  lesson(
    '写入、flush 与错误上下文', 15,
    'Write 抽象字节输出。writeln! 可以写入文件、缓冲区或内存向量，返回的结果必须处理。使用 BufWriter 时，显式 flush 才能把刷新遇到的错误交给上层。',
    '把目标写成 &mut impl Write，调用者仍然拥有输出目标，可以在写入后继续使用。这里先写入 Vec<u8>，再把字节解成字符串核对换行。',
    'flush 表示把缓冲移交给下层，不承诺数据已持久化到物理介质。需要持久性时还要了解文件同步和替换策略。',
    '把输出目标改为固定长度的可变切片，观察空间不足时 write_all 或 writeln! 返回的错误。',
    `use std::io::{self, Write};

fn report(out: &mut impl Write, n: usize) -> io::Result<()> {
    write!(out, "total={n}")?;
    out.flush()
}
fn render(n: usize) -> String {
    let mut bytes = Vec::new();
    report(&mut bytes, n).unwrap();
    String::from_utf8(bytes).unwrap()
}`,
    ['write!', 'writeln!'],
    '每条统计记录后补一个换行，保证多次写入时记录分开。',
    [['render(3)', '"total=3\\n"'], ['render(0)', '"total=0\\n"']],
    '应该在哪里处理最终缓冲刷新失败？',
    ['显式检查 flush 的结果', '仅靠析构时打印', '忽略写入结果'], 0,
    '显式 flush 让调用方有机会报告并处理写入失败。',
  ),
  lesson(
    '声明宏、格式与静态检查', 17,
    'macro_rules! 匹配语法片段并在编译期展开。$x:expr 接收表达式，$(...),* 允许逗号分隔的多项输入。与函数相比，宏还能生成重复的语法结构。',
    '先把宏理解为一段展开后的 Rust。若把实参表达式展开两遍，带副作用的函数也会执行两遍。用局部绑定只求值一次，再使用绑定结果。',
    '宏不能绕过类型与借用检查。过程宏是另一类机制，通常由独立的 proc-macro crate 对输入的 TokenStream 做转换。',
    '用 cargo fmt --check 检查格式，运行 cargo clippy --all-targets 查看潜在问题，再用 cargo test 验证行为。试改成接收两个表达式的求和宏。',
    `macro_rules! twice {
    ($x:expr) => {{
        $x + $x
    }};
}
fn demo() -> (i32, i32) {
    let mut n = 0;
    let total = twice!({ n += 1; n });
    (total, n)
}`,
    ['$x + $x', `let value = $x;
        value + value`],
    '让宏的实参只计算一次，再把该整数与自身相加。',
    [['demo()', '(2, 1)'], ['twice!(2 + 1)', '6']],
    '为什么初始版本中 n 增加了两次？',
    ['编译器重试了调用', '宏自动开启线程', '展开后出现了两份实参表达式'], 2,
    '宏复制的是表达式语法，两个位置都会在运行时求值。',
  ),
])

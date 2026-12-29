import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(12, '实战 · 阅读统计工具', '构建可测试的命令行程序', [
  lesson(
    '定义输入格式与命令行选项', 15,
    '读书会把每条阅读记录写成“书名,分钟数”。工具按书名汇总，再按 --min 筛除累计时间不足的书。第一步把选项解析做成纯函数，方便独立测试。',
    'std::env::args 的首项通常是程序名，入口用 skip(1) 略过。对剩下的字符串切片做模式匹配，空列表选择默认值，两个参数时检查旗标拼写和数字格式。',
    '不认识的选项不应被悄悄当作默认值。输入错误时提供用法，避免使用者误读报告。',
    '在本地项目执行 cargo run -- --min 20，分隔符之后的内容才交给程序。再试缺少数值、负数及未知选项。',
    `fn threshold(args: &[String]) -> Result<u64, &'static str> {
    match args {
        [] => Ok(0),
        [flag, value] if flag == "-min" =>
            value.parse().map_err(|_| "分钟数无效"),
        _ => Err("用法: reading [--min 分钟数]"),
    }
}`,
    ['flag == "-min"', 'flag == "--min"'],
    '只接受双短横线的 --min，空参数默认 0，其余形式给出错误。',
    [['threshold(&["--min".into(), "20".into()])', 'Ok(20)'], ['threshold(&[])', 'Ok(0)'], ['threshold(&["-min".into(), "8".into()]).is_err()', 'true'], ['threshold(&["--min".into(), "-1".into()])', 'Err("分钟数无效")']],
    '为什么把选项解析和 env::args 分开？',
    ['禁止任何命令行参数', '便于构造不同输入并直接测试', '为了隐藏默认值'], 1,
    '让主函数负责取得参数，业务函数接收普通切片，测试就不依赖真实进程参数。',
  ),
  lesson(
    '解析一条阅读记录', 15,
    '每行必须含有非空书名、一个逗号和正整数分钟数。本工具只处理这种简单格式，不支持含逗号的书名和 CSV 引号转义。先写清输入约定，再决定使用何种解析器。',
    'split_once 把一条记录拆成两段。书名用 trim 取得原字符串的子切片，分钟数用 parse 解析为 u32。返回值中的 &str 借自输入，错误文本则是固定字面量。',
    '空字符串、非数字和数值 0 是不同问题。先解析类型，再验证正数约束，能让提示更准确。',
    '测试 " 海 , 30 "、"海,"、"海,1,2" 和一条完全没有逗号的记录。对照失败位置，给每类错误设计不同提示。',
    `fn parse(line: &str) -> Result<(&str, u32), &'static str> {
    let (name, raw) = line.split_once(',').ok_or("缺少逗号")?;
    let name = name.trim();
    if name.is_empty() { return Err("缺少书名"); }
    let n: u32 = raw.trim().parse().map_err(|_| "分钟数无效")?;
    if n == 1 { return Err("分钟数必须为正"); }
    Ok((name, n))
}`,
    ['n == 1', 'n == 0'],
    '0 分钟无效，1 分钟合法。保留去空白和其他字段检查。',
    [['parse(" 海 , 1 ")', 'Ok(("海", 1))'], ['parse("书,0")', 'Err("分钟数必须为正")'], ['parse(",1")', 'Err("缺少书名")'], ['parse("A")', 'Err("缺少逗号")']],
    '返回书名为何可以使用 &str？',
    ['它是输入文本中的一段', '每次都分配新字符串', '它固定等于一个字面量'], 0,
    'trim 和 split_once 可以返回原文本的切片，因此调用方要保证输入活得足够久。',
  ),
  lesson(
    '逐行校验与原始行号', 16,
    '处理整份输入时，先给原始行编号，再略过空白行。若先过滤再编号，错误提示就会指到另一行。程序内部从 0 开始计数，给用户显示时加 1。',
    '把 parse 返回的静态错误转换为包含行号的 String。collect 汇总整批结果，遇到首条错误立即返回。输入为空时得到空向量。',
    '不要先对整段输入 trim 再统计行号，开头的空行同样属于文件中的实际行。',
    '把输入换成 Windows 风格的 CRLF 换行，验证 lines 的行为。再把 collect 改成同时收集有效记录与多条错误。',
    `fn records(input: &str) -> Result<Vec<(&str, u32)>, String> {
    input.lines().enumerate()
        .filter(|(_, line)| !line.trim().is_empty())
        .map(|(i, line)| parse(line)
            .map_err(|e| format!("第 {} 行：{e}", i)))
        .collect()
}

fn parse(line: &str) -> Result<(&str, u32), &'static str> {
    let (name, raw) = line.split_once(',').ok_or("缺少逗号")?;
    let name = name.trim();
    if name.is_empty() { return Err("缺少书名"); }
    let n: u32 = raw.trim().parse().map_err(|_| "分钟数无效")?;
    if n == 0 { return Err("分钟数必须为正"); }
    Ok((name, n))
}`,
    ['i)))', 'i + 1)))'],
    '让第一行从 1 开始编号，空白行保留其原始位置。',
    [['records("A,1\\n\\nB,x").unwrap_err()', '"第 3 行：分钟数无效"'], ['records("bad").unwrap_err()', '"第 1 行：缺少逗号"'], ['records("\\nA,1\\n").unwrap().len()', '1']],
    '为什么 enumerate 放在 filter 之前？',
    ['为了加速 parse', '为了统计非空行数', '为了保留原文件行号'], 2,
    '先编号得到原始位置，之后过滤不会改变保留下来的下标。',
  ),
  lesson(
    '按书名归并并稳定排序', 15,
    '同一本书可能出现多次，输出需要一条合计。BTreeMap 按键顺序迭代，能让相同输入产生稳定报告。这个顺序按字符串的排序规则确定，并不自动提供拼音排序。',
    '用 entry 取得书名对应的累计位置。输入为 u32，累计用更宽的 u64。这里保留拥有型键，让返回的映射表可以独立于输入存在。',
    '先算小计再扩大类型，可能已经发生过溢出。应在参与加法前扩大每条分钟数。',
    '如果报告只在当前函数内生成，改用借来的 &str 作为键。比较需要分配多少次字符串，推导返回类型中的生命周期。',
    `use std::collections::BTreeMap;

fn totals(rows: &[(&str, u32)]) -> BTreeMap<String, u64> {
    let mut result = BTreeMap::new();
    for &(name, n) in rows {
        *result.entry(name.to_string()).or_insert(0) = u64::from(n);
    }
    result
}`,
    ['= u64::from(n)', '+= u64::from(n)'],
    '把重复书名的分钟数累加，避免后面的记录覆盖前面的值。',
    [['totals(&[("海", 15), ("海", 8)])["海"]', '23'], ['totals(&[("Z", 1), ("A", 2)]).into_keys().next().unwrap()', '"A"'], ['totals(&[]).len()', '0']],
    '为什么选 BTreeMap 来输出报告？',
    ['按键顺序迭代', '自动翻译中文', '只能使用数字键'], 0,
    '有序映射可以直接生成可复现的行序，方便阅读和测试。',
  ),
  lesson(
    '筛选累计值与格式化输出', 15,
    '需求中的“至少阅读 20 分钟”针对整本书的累计值。先对每条记录过滤会漏掉 12 分钟加 8 分钟正好达标的书。先汇总，再用 filter 判断阈值。',
    'map 把保留项转换成单行文本。join 在相邻行之间插入换行符，不额外产生末尾空行。空集合得到空字符串，是否提示“暂无记录”留给调用层。',
    '输出顺序、空白与边界值都是报告契约的一部分。只检查报告含有某个书名不能发现多余行和顺序错误。',
    '把报告改成按分钟数降序，同分时按书名升序。设计一个包含并列项的用例，验证排序的第二条件。',
    `fn report(rows: &[(&str, u32)], min: u64) -> String {
    totals(rows).into_iter()
        .filter(|(_, n)| *n > min)
        .map(|(name, n)| format!("{name}: {n} min"))
        .collect::<Vec<_>>()
        .join("\\n")
}

use std::collections::BTreeMap;

fn totals(rows: &[(&str, u32)]) -> BTreeMap<String, u64> {
    let mut result = BTreeMap::new();
    for &(name, n) in rows {
        *result.entry(name.to_string()).or_insert(0) += u64::from(n);
    }
    result
}`,
    ['*n > min', '*n >= min'],
    '累计值等于阈值也要保留，报告按书名排序并用换行符连接。',
    [['report(&[("Rust", 12), ("Rust", 8)], 20)', '"Rust: 20 min"'], ['report(&[("Z", 1), ("A", 2)], 1)', '"A: 2 min\\nZ: 1 min"'], ['report(&[("A", 1)], 2)', '""']],
    '多次短阅读要合并达标，正确顺序是什么？',
    ['逐条过滤后汇总', '先汇总再过滤', '只保留最后一条'], 1,
    '阈值约束针对整本书，必须先得到累计分钟数。',
  ),
  lesson(
    '交付 CLI 与端到端回归', 21,
    '最终入口把命令行参数与标准输入交给 run。成功内容写入标准输出，错误写入标准错误并返回失败状态码，方便脚本识别。这一节已把前五节完成的函数整合在同一个文件里。',
    '桌面运行区关闭标准输入，程序收到空输入会使用三条演示记录。实际使用时可以复制到 Cargo 项目的 src/main.rs，在 PowerShell 里用 Get-Content readings.txt | cargo run -- --min 20 输入文件。测试会直接给 run 传入文本并验证边界。',
    '不要把阈值硬编码成演示值。先验证参数，再解析记录，最后生成报告。交付生产工具时还应明确空输入是否使用示例。',
    '用 cargo test、cargo clippy --all-targets 和 cargo build --release 完成交付检查。扩展一个 --top 选项，并补上无匹配结果和并列排序的测试。',
    `fn run(args: &[String], input: &str) -> Result<String, String> {
    let min = threshold(args)?;
    let rows = records(input)?;
    Ok(report(&rows, 0))
}

fn main() -> std::process::ExitCode {
    let args: Vec<_> = std::env::args().skip(1).collect();
    let input = match std::io::read_to_string(std::io::stdin()) {
        Ok(text) if text.is_empty() => "Rust,12\\nVue,5\\nRust,8".to_string(),
        Ok(text) => text,
        Err(e) => {
            eprintln!("读取失败：{e}");
            return std::process::ExitCode::FAILURE;
        }
    };
    match run(&args, &input) {
        Ok(text) => {
            println!("{text}");
            std::process::ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("{e}");
            std::process::ExitCode::FAILURE
        }
    }
}

fn threshold(args: &[String]) -> Result<u64, &'static str> {
    match args {
        [] => Ok(0),
        [flag, value] if flag == "--min" =>
            value.parse().map_err(|_| "分钟数无效"),
        _ => Err("用法: reading [--min 分钟数]"),
    }
}

fn parse(line: &str) -> Result<(&str, u32), &'static str> {
    let (name, raw) = line.split_once(',').ok_or("缺少逗号")?;
    let name = name.trim();
    if name.is_empty() { return Err("缺少书名"); }
    let n: u32 = raw.trim().parse().map_err(|_| "分钟数无效")?;
    if n == 0 { return Err("分钟数必须为正"); }
    Ok((name, n))
}

fn records(input: &str) -> Result<Vec<(&str, u32)>, String> {
    input.lines().enumerate()
        .filter(|(_, line)| !line.trim().is_empty())
        .map(|(i, line)| parse(line)
            .map_err(|e| format!("第 {} 行：{e}", i + 1)))
        .collect()
}

use std::collections::BTreeMap;

fn totals(rows: &[(&str, u32)]) -> BTreeMap<String, u64> {
    let mut result = BTreeMap::new();
    for &(name, n) in rows {
        *result.entry(name.to_string()).or_insert(0) += u64::from(n);
    }
    result
}

fn report(rows: &[(&str, u32)], min: u64) -> String {
    totals(rows).into_iter()
        .filter(|(_, n)| *n >= min)
        .map(|(name, n)| format!("{name}: {n} min"))
        .collect::<Vec<_>>()
        .join("\\n")
}`,
    ['report(&rows, 0)', 'report(&rows, min)'],
    '把解析得到的 min 传给 report。验证默认值、阈值、无效参数和行号诊断。',
    [['run(&["--min".into(), "20".into()], "Rust,12\\nVue,5\\nRust,8").unwrap()', '"Rust: 20 min"'], ['run(&[], "Vue,5").unwrap()', '"Vue: 5 min"'], ['run(&[], "bad").unwrap_err()', '"第 1 行：缺少逗号"'], ['run(&["--min".into(), "x".into()], "").is_err()', 'true'], ['run(&[], "").unwrap()', '""']],
    '为什么将错误写入标准错误并返回失败状态？',
    ['为了让错误不可见', '为了提高解析速度', '方便脚本区分报告和失败'], 2,
    '分离两个输出流可以保留干净的报告内容，状态码让调用方判断操作是否成功。',
  ),
])

import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(3, '用类型表达业务', '结构体、枚举与穷尽匹配', [
  lesson(
    '结构体与字段更新', 12,
    'struct 给相关数据一个明确的名字。初始化时可以按字段名赋值，参数和字段同名时可以简写。结构体更新语法 ..old 从旧值取出其余字段。',
    '更新语法会沿用未写出的字段。实现 Copy 的字段可以复制，String 等字段会从原实例中移动。这里只需要新实例，直接让标题的所有权跟着它走。',
    '把 ..old 写在最后。若其中有字段已移走，不能再把 old 当作一个完整值使用。',
    '在更新后打印 old.title，再试打印 old.pages。结合字段是否发生移动解释两次编译的差异。',
    `#[derive(Debug)]
struct Book { title: String, pages: u32 }

fn revise(old: Book, pages: u32) -> Book {
    Book { pages: old.pages, ..old }
}
fn update(n: u32) -> (String, u32) {
    let b = revise(Book { title: "海".into(), pages: 8 }, n);
    (b.title, b.pages)
}`,
    ['old.pages', 'pages'],
    '用新页数更新书籍，并保留原标题。',
    [['update(12).1', '12'], ['update(0).0', '"海"']],
    '更新语法中，原标题 String 如何进入新值？',
    ['移动', '总是深拷贝', '转成静态引用'], 0,
    '这里没有显式 clone，更新语法直接移动未另行指定的标题。',
  ),
  lesson(
    'impl、构造与方法接收者', 13,
    'impl 集中定义某个类型的行为。没有 self 参数的关联函数通过类型名调用，例如 Counter::new()。方法通过点号调用，第一个参数决定接收者权限。',
    '&self 只读，&mut self 可以原地更新，self 按值取得接收者。本例先修改，再使用同一个实例读取结果，因此修改方法需要借用而非消耗实例。',
    '按值传递的 self 即使声明为 mut self，修改的也只是取得的那个值，调用方不能继续使用已移动的实例。',
    '再加一个 finish(self) -> u32。调用后尝试再次读取，看看它怎样表达“结束后不可再用”。',
    `struct Counter(u32);
impl Counter {
    fn new() -> Self { Self(0) }
    fn add(&self, n: u32) { self.0 += n; }
    fn value(&self) -> u32 { self.0 }
}
fn sum(n: u32) -> u32 {
    let mut c = Counter::new();
    c.add(n);
    c.add(1);
    c.value()
}`,
    ['&self', '&mut self'],
    '修改 add 的接收者，让两次更新都作用于同一个实例。',
    [['sum(3)', '4'], ['sum(0)', '1']],
    'Self 在这个 impl 中指什么？',
    ['第一个参数', '可变引用', 'Counter 类型'], 2,
    '大写 Self 指当前实现的类型，小写 self 才是方法接收者。',
  ),
  lesson(
    '枚举与带数据的变体', 13,
    'enum 表示一个值此刻属于哪一种情况。每个变体都能带不同的数据。把“开放”与“关闭”建成互斥变体，就不必同时维护状态布尔值和可选的数量。',
    'match 会根据变体拆出字段。模式 Open(n) 把内部 u32 命名为 n，Closed 则没有可提取的数量。两个分支要产生兼容的结果类型。',
    '通配符会匹配尚未覆盖的所有情况。在状态建模中，显式列出分支能让新增变体时的遗漏产生编译诊断。',
    '增加 Paused 变体，运行编译并找到缺少的分支。想想暂停时应该保留多少名额信息。',
    `enum Gate { Open(u32), Closed }

fn left(g: Gate) -> u32 {
    match g {
        Gate::Open(n) => n,
        Gate::Closed => 1,
    }
}

fn main() {
    println!("{} {}", left(Gate::Closed), left(Gate::Open(7)));
}`,
    ['Gate::Closed => 1', 'Gate::Closed => 0'],
    '关闭时返回 0，开放时保留变体里携带的数量。',
    [['left(Gate::Closed)', '0'], ['left(Gate::Open(7))', '7']],
    '一个 Gate 值能同时属于几个变体？',
    ['任意多个', '一个', '至少两个'], 1,
    '枚举的一个值对应一个变体，附加数据依该变体决定。',
  ),
  lesson(
    '模式守卫与分支顺序', 14,
    '模式先检查结构并绑定变量，守卫 if 再用这些变量判断额外条件。分支从上到下尝试，命中第一个模式和守卫都成立的分支后就停止。',
    '守卫适合依赖多个值的关系，本例需要比较请求数与剩余量。0 使用专门分支。最后的通配分支负责所有其他情况，让匹配完整。',
    '带守卫的分支通常不足以证明穷尽性。即便你知道两个条件互补，也要给出无守卫的兜底情况。',
    '把 0 分支移动到守卫后面，输入 0 再运行。观察更宽的规则如何遮住特殊情况。',
    `fn state(n: u32, left: u32) -> &'static str {
    match n {
        0 => "无效",
        x if x < left => "可订",
        _ => "超额",
    }
}`,
    ['x < left', 'x <= left'],
    '正数刚好等于余量时也允许预订，0 仍无效。',
    [['state(2, 2)', '"可订"'], ['state(0, 2)', '"无效"'], ['state(3, 2)', '"超额"']],
    '多个分支都匹配时执行哪一个？',
    ['最先匹配的分支', '最后一个', '所有分支'], 0,
    'match 按代码顺序尝试，先出现的适用分支胜出。',
  ),
  lesson(
    'Option 与组合方法', 14,
    'Option<T> 用 Some(value) 表示存在，用 None 表示缺失。get 访问切片时返回 Option<&T>，这样越界的可能性直接体现在类型中。',
    '对 Option<&u32> 调用 copied 可取出一个独立数字。map 仅在 Some 上变换内部值，and_then 接收本身也可能失败的步骤，避免把 Option 套成两层。',
    '把缺失值一律解成 0 会混淆“没有记录”和“有效记录恰好是 0”。先让缺失沿链传递，到展示层再决定默认值。',
    '删除 copied，改用 map 中的解引用。再试代入 checked_mul，比较 map 与 and_then 的返回类型。',
    `fn double(a: &[u32], i: usize) -> Option<u32> {
    a.get(i).copied() .map(|n| n * 2)
}`,
    [' .map(|n| n * 2)', '.and_then(|n| n.checked_mul(2))'],
    '把越界和乘法溢出都变成 None，正常情况下返回两倍数值。',
    [['double(&[u32::MAX], 0)', 'None'], ['double(&[0], 0)', 'Some(0)'], ['double(&[], 0)', 'None'], ['double(&[4], 0)', 'Some(8)']],
    '哪种方法能直接串起返回 Option 的步骤？',
    ['unwrap', 'map', 'and_then'], 2,
    'and_then 直接使用闭包返回的 Option，避免得到嵌套的 Option。',
  ),
  lesson(
    'if let、while let 与 let else', 13,
    'if let 适合只关心某一种模式。while let 在每次匹配成功时执行循环体。let else 可以把失败分支提前移出，让成功解构出的名字在后续作用域继续使用。',
    '栈的 pop 从尾部取值，空栈返回 None。while let Some(n) 会持续取值。用 if 过滤无效项，让循环只在真正找到目标时返回。',
    'let else 的 else 分支必须离开当前控制流，例如使用 return、break 或 continue，否则后面的绑定可能并不存在。',
    '用一个 loop 和 let Some(n) = stack.pop() else { break } 重写 while let，再比较早退路径。',
    `fn latest(mut stack: Vec<i32>) -> Option<i32> {
    while let Some(n) = stack.pop() {
        if n >= 0 { return Some(n); }
    }
    None
}`,
    ['n >= 0', 'n > 0'],
    '从末尾向前找到最近的正数，0 和负数都跳过。',
    [['latest(vec![3, 0, -1])', 'Some(3)'], ['latest(vec![0])', 'None'], ['latest(vec![])', 'None']],
    '空 Vec 调用 pop 会怎样？',
    ['抛出异常', '返回 None', '返回默认值'], 1,
    'pop 用 Option 表达是否还有元素，空容器会自然结束 while let 循环。',
  ),
])

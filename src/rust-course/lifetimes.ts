import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(6, '生命周期与迭代器', '关联引用、捕获环境与惰性求值', [
  lesson(
    '多个输入与返回引用', 16,
    '函数返回引用时，调用方需要知道结果可能借自哪个输入。两个无关的 &str 都可能被返回，仅靠函数体里的条件无法在公开签名中表达这种关系。',
    '把两个参数和结果都写成同一个生命周期参数，调用方就可以在两份输入都有效的区间内使用结果。具体的所有者仍可活得一长一短。',
    '生命周期标注不会让局部 String 延长寿命。需要把新建内容带出函数时，应返回拥有内容的值。',
    '让第二个字符串在内层块创建，尝试在块外打印结果。即使这次第一个更长，也要遵守签名承诺的范围。',
    `fn longer(a: &str, b: &str) -> &str {
    if a.len() >= b.len() { a } else { b }
}`,
    ['(a: &str, b: &str) -> &str', `<'a>(a: &'a str, b: &'a str) -> &'a str`],
    '显式关联两个输入与返回值，按字节长度选择较长的字符串，同长返回第一个。',
    [['longer("a", "book")', '"book"'], ['longer("ab", "cd")', '"ab"']],
    '生命周期参数主要描述什么？',
    ['引用有效期之间的关系', '分配的字节数', '函数执行时长'], 0,
    '标注表达调用者和函数共同遵循的借用关系。',
  ),
  lesson(
    '借用字段与生命周期省略', 15,
    '结构体保存引用时必须表达被借用数据的有效期。Page 只保存正文切片，无需复制全文。结构体本身不能比它引用的数据活得更久。',
    '方法返回引用并有 &self 参数时，省略规则通常会把返回引用关联到 self 的借用。若返回值直接来自已保存的长寿命字段，可以显式写出字段对应的生命周期。',
    '把生命周期随手改成 static 会要求输入始终有效，普通局部 String 往往无法满足它。',
    '把 first 的返回值显式标为与 text 一致的生命周期，在临时 Page 消失后继续用结果，比较两种签名。',
    `struct Page<'a> { text: &'a str }
impl<'a> Page<'a> {
    fn first(&self) -> &str {
        self.text.split(' ').next().unwrap_or("")
    }
}
fn word(s: &str) -> String {
    Page { text: s }.first().to_string()
}`,
    [`split(' ')`, 'split_whitespace()'],
    '保持借用字段不变，正确跳过前导空白和连续空白。',
    [['word("   海 风")', '"海"'], ['word("")', '""'], ['word("Rust book")', '"Rust"']],
    '这里的 first 省略返回生命周期后，默认关联到谁？',
    ['整个程序', '&self 的借用', '本地临时值'], 1,
    '方法的接收者借用可以为省略的输出引用提供生命周期。',
  ),
  lesson(
    '闭包的捕获方式', 14,
    '闭包可以读取、修改或取得外部变量。编译器按闭包体所需的操作推断捕获方式。move 强制按值捕获所用环境，常用于把闭包返回给调用方。',
    '返回的加法器离开工厂函数后仍要读 step，因此需要自己保存这个数字。i32 实现 Copy，按值捕获会复制它，不会借用即将离开的局部位置。',
    'move 描述环境如何进入闭包。能否反复调用，还取决于执行函数体时是否把捕获值移出。',
    '捕获 String，比较每次只读字符串长度与直接返回整个字符串对可调用次数的影响。',
    `fn adder(step: i32) -> impl Fn(i32) -> i32 {
    |n| n + step
}`,
    ['|n| n + step', 'move |n| n + step'],
    '让返回的闭包拥有自己的 step，离开 adder 后也能调用。',
    [['adder(3)(4)', '7'], ['adder(-1)(0)', '-1']],
    'move 闭包一定只能调用一次吗？',
    ['一定', '仅数字能反复调用', '不一定，要看函数体如何使用捕获值'], 2,
    '只读自己持有的数据仍然可以实现 Fn。',
  ),
  lesson(
    'Fn、FnMut 与 FnOnce', 15,
    'FnOnce 允许消耗闭包一次。FnMut 可以通过可变访问多次调用，Fn 可以通过共享访问调用。实现 Fn 的闭包也满足 FnMut 和 FnOnce。',
    '接口要根据自己如何调用回调决定约束。需要调用两次且允许回调维护计数，就选择 FnMut，并让接收回调的局部绑定可变。',
    '给参数添加 mut 只允许可变使用该绑定。若 trait 约束仍是 Fn，修改捕获状态的闭包依然不能传入。',
    '把回调改成只返回一个常量，再把约束改回 Fn，验证只读闭包能同时满足这两类接口。',
    `fn twice(f: impl Fn() -> i32) -> i32 {
    f() + f()
}
fn sum(start: i32) -> i32 {
    let mut n = start;
    twice(|| { n += 1; n })
}`,
    ['f: impl Fn()', 'mut f: impl FnMut()'],
    '让 twice 接受能修改捕获变量的闭包，依次调用两次并相加。',
    [['sum(0)', '3'], ['sum(10)', '23']],
    '只保证 FnOnce 时能否无条件调用两次？',
    ['不能', '能', '只要变量声明了 mut 就能'], 0,
    'FnOnce 允许第一次调用消耗闭包，类型系统没有第二次调用的保证。',
  ),
  lesson(
    '迭代器的所有权与惰性', 14,
    'iter 产生共享引用，iter_mut 产生可变引用，对拥有的 Vec 调用 into_iter 会取走集合并交出元素。选择哪一种取决于接下来是否还要用原集合。',
    'map 和 filter 通常只创建惰性适配器，直到 sum、collect 或 for 开始消费才逐项执行。filter 的谓词接收当前项的引用，copied 可以先让简单数字按值流动。',
    '创建了迭代器却没有消费它，放在 map 里的操作可能一次也不执行。需要副作用时，使用 for 往往更直观。',
    '在 map 闭包里加打印，然后在它后面串 take(1)。观察找出首个符合条件的项需要读取多少输入。',
    `fn score(xs: &[i32]) -> i32 {
    xs.iter().copied()
        .filter(|n| *n >= 0)
        .map(|n| n + 1)
        .sum()
}`,
    ['*n >= 0', '*n > 0'],
    '只对正数加一再求和，0 不应产生额外积分。',
    [['score(&[-1, 0, 2])', '3'], ['score(&[])', '0'], ['score(&[1, 3])', '6']],
    '哪一步触发本例中的迭代消费？',
    ['filter', 'sum', 'map'], 1,
    'sum 请求每个输出项，带动上游适配器工作。',
  ),
  lesson(
    '自定义 Iterator 与短路', 16,
    '实现 Iterator 需要定义关联类型 Item 和 next。每次 next 要么交回 Some(item) 并推进状态，要么用 None 表达这次没有更多元素。',
    '倒计时在 0 停止，先保存当前项再递减。消费方只看到一个逐项产出的序列，因此可以直接使用 take 和 collect。try_fold 还能借助 Option 或 Result 提前结束归约。',
    '只返回 Some 而忘记推进状态，直接 collect 可能持续分配内存。测试新迭代器时先用 take 限制长度。',
    '为 Counter 实现 size_hint，再用 find 找第一个偶数，看看后续 next 从何处继续。',
    `struct Counter(u8);
impl Iterator for Counter {
    type Item = u8;
    fn next(&mut self) -> Option<u8> {
        if self.0 == 0 { return None; }
        let n = self.0;
        self.0 -= 1;
        Some(self.0)
    }
}`,
    ['Some(self.0)', 'Some(n)'],
    '依次交出当前值到 1，0 只作为结束条件。',
    [['Counter(3).take(5).collect::<Vec<_>>()', 'vec![3, 2, 1]'], ['Counter(0).next()', 'None'], ['Counter(5).take(2).sum::<u8>()', '9']],
    'next 的返回类型是？',
    ['Self::Item', 'Vec<Self::Item>', 'Option<Self::Item>'], 2,
    'Some 携带下一项，None 告诉消费者可以停止。',
  ),
])

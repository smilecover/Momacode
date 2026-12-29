import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(5, '泛型与 Trait', '用约束、关联类型和分发设计接口', [
  lesson(
    '泛型函数与 where 约束', 14,
    '泛型参数 T 让多种具体类型共用算法。函数体只能使用签名承诺的能力。比较两个 T 需要比较能力，把切片里的值按值取出还涉及所有权。',
    '这里让较大值的参数直接按值传入，选中一个再移动给调用者，因此不要求 Copy。Ord 提供全序，where 子句适合把一组要求集中放在函数签名之后。',
    '给 T 随意添加 Clone 或 Copy 会排除许多本可以使用的类型。先列出函数体真正做了哪些操作。',
    '用 String 调用函数。再尝试传入浮点数，思考 NaN 为什么令标准浮点类型无法直接满足 Ord。',
    `fn larger<T>(a: T, b: T) -> T
where T: Sized
{
    if a >= b { a } else { b }
}`,
    ['where T: Sized', 'where T: Ord'],
    '为 T 声明全序比较能力，允许整数和 String 参与比较。',
    [['larger(2, 7)', '7'], ['larger(String::from("a"), String::from("b"))', '"b"']],
    '为什么无需 Copy？',
    ['每个参数的所有权已经传入', '泛型总会复制', 'Ord 自动实现 Copy'], 0,
    '可以把选中的参数直接移动出去，另一项自然释放。',
  ),
  lesson(
    '自定义 Trait 与默认方法', 14,
    'trait 描述一组行为。实现者可以提供必须的方法，还可以沿用带有方法体的默认实现。默认实现能调用同一 trait 的其他方法，本例用它统一输出格式。',
    'impl Label for Book 把行为与具体类型连接起来。方法接收 &self，从对象借用标题。format! 再把借来的片段组合成独立的字符串返回。',
    '实现已有的外部 trait 时要遵守一致性与孤儿规则。常用做法是用本地新类型包住外部值，再为新类型实现 trait。',
    '添加一个 Film 类型复用默认方法，再只为 Film 覆盖 label，比较两个实现。',
    `trait Label {
    fn name(&self) -> &str;
    fn label(&self) -> String {
        format!("《{}》", self.name())
    }
}
struct Book(String);
impl Label for Book {
    fn name(&self) -> &str { "书名" }
}`,
    ['"书名"', '&self.0'],
    '让 Book 返回自己保存的标题，复用默认 label 生成书名号。',
    [['Book("海风".into()).label()', '"《海风》"'], ['Book("山".into()).label()', '"《山》"']],
    '默认方法能调用必须由具体类型实现的方法吗？',
    ['仅限结构体', '可以', '不能'], 1,
    '默认方法可以依赖 trait 声明的其他行为，由具体实现补齐。',
  ),
  lesson(
    '关联类型与迭代接口', 15,
    '关联类型把某个输出类型放到 trait 实现中。Iterator 的 Item 就是典型例子。使用者可以写 I::Item 引用该迭代器产出的元素类型。',
    '在同一份具体实现中，关联类型已经确定。约束 I: Iterator<Item = u32> 要求输入确实逐项产出 u32，调用处不必再重复写元素类型。',
    '普通泛型 trait 可以在满足规则时为同一类型选择不同参数。关联类型由选定的具体实现确定。',
    '把源类型改成保存 String 的结构体，修改关联类型以及方法签名，看看调用方哪些地方无需变化。',
    `trait Source {
    type Item;
    fn take(self) -> Self::Item;
}
struct Seat(u32);
impl Source for Seat {
    type Item = String;
    fn take(self) -> Self::Item { self.0 }
}`,
    ['String', 'u32'],
    '把关联类型与座位编号的真实类型对齐。',
    [['Seat(7).take()', '7'], ['Seat(0).take()', '0']],
    'Self::Item 指向什么？',
    ['实例本身', '泛型函数名', '当前实现选择的关联类型'], 2,
    'Seat 的 Source 实现决定了 take 的返回类型。',
  ),
  lesson(
    'impl Trait 与静态分发', 15,
    '参数位置的 impl Trait 表示调用者可以传入满足条件的具体类型。返回位置的 impl Trait 则由函数实现选择隐藏的具体类型，调用者只依赖公开能力。',
    '两个闭包表达式即使长得相似，具体类型也可能不同。返回 impl Iterator 时，让所有分支最终构造同一种迭代器类型，可以保留静态分发。',
    '不同的具体类型都实现 Iterator，并不意味着它们可随意从同一个 impl Iterator 返回。',
    '把范围换成不同链式适配器并在 if 两侧分别返回。观察类型不一致，再考虑是否值得改用 Box<dyn Iterator>。',
    `fn numbers(all: bool) -> impl Iterator<Item = u32> {
    if all { 1..4 } else { 1..=1 }
}`,
    ['if all { 1..4 } else { 1..=1 }', `let end = if all { 4 } else { 2 };
    1..end`],
    '统一返回半开区间。all 为真产生 1 至 3，为假只产生 1。',
    [['numbers(true).collect::<Vec<_>>()', 'vec![1, 2, 3]'], ['numbers(false).collect::<Vec<_>>()', 'vec![1]']],
    '返回 impl Iterator 时各返回路径需要怎样？',
    ['具有同一个具体返回类型', '只要元素数量相同', '必须返回 Vec'], 0,
    '调用方看见抽象能力，但编译器仍需确定同一个隐藏类型。',
  ),
  lesson(
    'dyn Trait 与动态分发', 16,
    '需要把不同具体类型装进同一个集合时，可以使用 &dyn Trait 或 Box<dyn Trait>。指向 trait 对象的指针携带数据指针及用于分发的方法表信息。',
    '遍历时通过 trait 接口调用方法，运行时选择对应实现。这里集合只借用对象，无需额外分配每个对象。泛型适合同一调用中类型确定的场景。',
    '用作 trait 对象需要满足 dyn 兼容性。例如无法通过普通对象分发一个带任意类型参数的通用方法，可考虑加 Self: Sized 将它排除在对象接口外。',
    '试着让两个类型返回不同的折扣，再用枚举与 match 重写。比较添加第三种类型时要修改哪些位置。',
    `trait Cost { fn cost(&self) -> u32; }
struct Adult;
struct Child;
impl Cost for Adult { fn cost(&self) -> u32 { 12 } }
impl Cost for Child { fn cost(&self) -> u32 { 6 } }
fn sum(items: &[&Adult]) -> u32 {
    items.iter().map(|x| x.cost()).sum()
}`,
    ['&Adult', '&dyn Cost'],
    '让同一个切片可以包含成人票、儿童票两种实现。',
    [['sum(&[&Adult, &Child])', '18'], ['sum(&[&Child])', '6'], ['sum(&[])', '0']],
    '哪个参数可以借用实现 Cost 的多种具体类型？',
    ['&Adult', '&dyn Cost', 'u32'], 1,
    '&dyn Cost 可以指向不同的兼容实现，并通过共同的方法分发。',
  ),
  lesson(
    '常量泛型与数组长度', 14,
    '类型参数抽象类型，常量泛型则把数字等编译期常量作为参数。写 const N: usize 可以把数组长度 N 关联到输入与返回类型中。',
    '同一个 reverse 函数可以编译成处理多种长度数组的代码。长度不同的数组不能混当成同一类型，返回 [T; N] 让调用者知道长度保持不变。',
    '动态输入的长度要等到运行时才知道，此时使用切片或 Vec 更合适。',
    '把参数从数组改成 &mut [T]，在原位置翻转。对比两套 API 的所有权、长度和返回值设计。',
    `fn reverse<T, const N: usize>(mut data: [T; N]) -> [T; N] {
    let _ = N;
    data
}`,
    ['let _ = N;', 'data.reverse();'],
    '使用数组提供的原地反转能力，保留泛型元素和原长度。',
    [['reverse([1, 2, 3])', '[3, 2, 1]'], ['reverse(["左", "右"])', '["右", "左"]'], ['reverse([0u8; 0])', '[0u8; 0]']],
    'N 的值何时必须确定？',
    ['退出函数后', '运行循环时', '编译期'], 2,
    '数组长度参与类型构成，实例化时必须有确定的常量值。',
  ),
])

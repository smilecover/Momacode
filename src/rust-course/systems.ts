import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(11, '系统编程与边界', '布局、字节序、unsafe 和互操作', [
  lesson(
    '字节序与二进制协议', 14,
    '一个 u16 占两个字节。大端序把高位字节放在前面，小端序则先放低位。交换数据时需要明确协议约定，否则同一组字节会得到不同数值。',
    '用 from_be_bytes 读取大端数据，用 to_be_bytes 写回。数组的固定长度保证拼接恰好包含两个字节。若输入是任意长度的切片，应先检查长度或尝试转换。',
    '避免用本机字节序去猜协议。单测要使用两个字节不同的输入，才能可靠地发现方向颠倒。',
    '用 0x1234_u16.to_le_bytes() 查看字节顺序，再用大端和小端两种解析方法读回同一数组。',
    `fn read_header(bytes: [u8; 2]) -> u16 {
    u16::from_le_bytes(bytes)
}`,
    ['from_le_bytes', 'from_be_bytes'],
    '按协议约定的大端顺序读取头部数值。',
    [['read_header([0x01, 0x02])', '258'], ['read_header([0, 1])', '1'], ['read_header([255, 255])', '65535']],
    '大端字节 [1, 0] 表示多少？',
    ['256', '1', '0'], 0,
    '第一个字节贡献高八位，其值为 1 乘以 256。',
  ),
  lesson(
    '内存布局与对齐', 16,
    '类型大小决定数组相邻元素的间隔，对齐要求限制值可以放置的地址。字段之间和结构体尾部都可能存在填充。默认 Rust 布局不承诺按声明顺序排列所有字段。',
    '#[repr(C)] 让结构体采用目标平台上的 C 布局规则。size_of 给出总大小，align_of 给出对齐，offset_of! 可检查字段偏移。序列化通常要显式写字段以避开填充。',
    '有填充的结构体不能简单当作一串已初始化的协议字节。repr(C) 也不会自动处理协议要求的字节序。',
    '增加一个 u8 字段，比较把它放在 u32 前面和后面时的总大小。再去掉 repr(C) 观察当前平台的结果。',
    `#[repr(C)]
struct Header { kind: u8, id: u32 }

fn layout() -> (usize, usize) {
    (std::mem::size_of::<u8>(),
     std::mem::align_of::<Header>())
}`,
    ['size_of::<u8>()', 'size_of::<Header>()'],
    '返回完整 Header 的大小与对齐，包含平台需要的填充字节。',
    [['layout().0', 'std::mem::size_of::<Header>()'], ['layout().0 % layout().1', '0'], ['layout().0 >= 5', 'true']],
    '结构体大小为何可能大于字段大小之和？',
    ['变量名也保存在对象中', '可能包含对齐填充', '编译器会附加日志'], 1,
    '填充能让每个字段和数组中的下一个元素都满足相应对齐。',
  ),
  lesson(
    'unsafe 的安全前提', 18,
    '原始指针可以为空，也不直接携带引用的生命周期保证。解引用它需要 unsafe 块。编写安全接口时，必须能说明每次调用都满足指针有效、对齐正确、内容已初始化、访问不冲突等要求。',
    '示例先排除空切片，再从仍有效的共享切片取得指向首字节的指针。u8 已初始化且可以复制，读取期间原切片仍在。实际项目优先使用 first().copied()。',
    'unsafe 不会关闭普通类型检查或自动验证指针。没有证据证明前提成立时，保留安全实现。',
    '改写成 bytes.first().copied()，用相同用例对比。尝试为安全实现列出库接口已经替你承担的证明义务。',
    `fn first(bytes: &[u8]) -> Option<u8> {
    if bytes.is_empty() { return None; }
    let ptr = bytes.as_ptr();
    // SAFETY: bytes 非空，首字节在共享借用期间有效且已初始化。
    let value = unsafe { *ptr };
    Some(value.saturating_add(1))
}`,
    ['Some(value.saturating_add(1))', 'Some(value)'],
    '保留非空验证和安全说明，返回读取到的原始字节，不做加法。',
    [['first(&[4, 9])', 'Some(4)'], ['first(&[])', 'None'], ['first(&[255])', 'Some(255)']],
    '为什么要在读取前检查非空？',
    ['让指针变为可写', '关闭编译检查', '确保首个字节确实存在'], 2,
    '空切片没有可读的首元素，必须在原始指针解引用前排除。',
  ),
  lesson(
    'FFI 与 C 字符串', 17,
    'Rust 的 &str 依靠长度表示范围，C 风格字符串用结尾的零字节标记结束。CStr 表示借来的 C 字符串，CString 拥有自己的缓冲区。',
    'from_bytes_with_nul 先验证唯一结尾零字节以及内部是否含零，再用 to_str 检查 UTF-8。这里两次失败都转成 None。跨语言接口还要明确缓冲区归谁释放、能使用多久。',
    'extern "C" 选择调用约定。Rust 2024 的外部声明块需要 unsafe extern，声明者负责核对 ABI、类型和实际符号。不要直接传递普通 String 的内部布局。',
    '比较 b"hi"、b"hi\\0" 与 b"h\\0i\\0"。再把 UTF-8 解码改成有损转换，说明哪些输入会出现替换字符。',
    `use std::ffi::CStr;
fn decode(bytes: &[u8]) -> Option<&str> {
    std::str::from_utf8(bytes).ok()
}`,
    ['std::str::from_utf8(bytes).ok()', 'CStr::from_bytes_with_nul(bytes).ok()?.to_str().ok()'],
    '要求合法的 C 字符串和 UTF-8 编码，返回不含结尾零字节的文本。',
    [['decode(b"hi\\0")', 'Some("hi")'], ['decode(b"hi")', 'None'], ['decode(b"h\\0i\\0")', 'None'], ['decode(&[255, 0])', 'None']],
    'CStr 的 to_str 还要检查什么？',
    ['UTF-8 有效性', '系统时钟', '引用计数'], 0,
    '正确的零结尾只确定字节范围，其中的内容未必是合法 UTF-8。',
  ),
  lesson(
    '静态配置与 const fn', 15,
    'const 允许表达在编译期求得的常量。static 表示具有固定存储位置的静态项。const fn 在满足限制时能用于常量上下文，也能在普通运行时接受动态参数。',
    '按每页 8 条计算页数，可以先整数除法，再根据余数决定是否多分一页。直接使用 div_ceil 表达意图，还能避免先加 7 导致的溢出。',
    'const fn 只表示允许用于常量求值。在普通调用位置，不能由名字推断一定没有运行时代价。',
    '把分页大小变成 const 泛型参数。想清楚如何处理为零的页大小，再写出边界测试。',
    `const fn pages(count: usize) -> usize {
    count / 8
}
const PAGES: usize = pages(17);`,
    ['count / 8', 'count.div_ceil(8)'],
    '按每页 8 个元素向上取整，空集合仍为零页。',
    [['PAGES', '3'], ['pages(16)', '2'], ['pages(0)', '0'], ['pages(usize::MAX)', 'usize::MAX / 8 + 1']],
    'const fn 可以在哪里调用？',
    ['只能在编译期', '常量上下文和普通运行时', '只能从宏调用'], 1,
    '只要参数和操作满足常量求值要求，就能在 const 上下文中使用，也支持普通调用。',
  ),
  lesson(
    '按需分配与性能测量', 16,
    'Cow 是写时克隆容器，既能借用已有内容，也能持有独立副本。只读路径返回 Borrowed，确实需要生成新内容时才返回 Owned。',
    '本例仅规范化 ASCII 大写字母。先扫描是否有大写，再决定是否分配。对已经合规的输入能省掉复制，全部需要转换时可能多一次扫描，因此要根据真实输入分布衡量。',
    '性能测试前确认输出正确。用 release 构建、代表性样本和多轮测量，避免从一次调试运行推断瓶颈。',
    '用 cargo build --release 构建本地程序，对比全小写、全大写和少量大写三组数据。使用 std::hint::black_box 减少无用计算被优化掉的干扰。',
    `use std::borrow::Cow;
fn normalize(s: &str) -> Cow<'_, str> {
    if s.bytes().any(|b| b.is_ascii_uppercase()) {
        Cow::Owned(s.to_ascii_lowercase())
    } else {
        Cow::Owned(s.to_string())
    }
}`,
    ['Cow::Owned(s.to_string())', 'Cow::Borrowed(s)'],
    '不需要转换时直接借用，出现 ASCII 大写时才创建小写结果。',
    [['matches!(normalize("rust"), Cow::Borrowed(_))', 'true'], ['normalize("Rust").as_ref()', '"rust"'], ['matches!(normalize("海"), Cow::Borrowed(_))', 'true']],
    '什么时候适合返回 Cow::Borrowed？',
    ['必须重新编码内容', '原值已经释放', '输入仍有效且无需改变'], 2,
    '原有切片能直接满足需要时，借用可避免不必要的新分配。',
  ),
])

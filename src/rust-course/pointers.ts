import { chapter } from '../course.ts'
import { lesson } from './lesson.ts'

export default chapter(7, '智能指针与资源', '理解堆分配、析构和共享所有权', [
  lesson(
    'Box 与递归数据', 14,
    '直接在节点里放一个同类型节点会导致布局无限展开。Box<T> 拥有放在堆上的值，父节点只需保存固定大小的间接指针，因此可以表示任意有限深度的链。',
    '遍历时用 as_deref 把 Option<Box<Node>> 借成 Option<&Node>。读者沿链访问，节点仍由上层拥有，离开作用域后依次释放。',
    'Box 仍然有单一所有者。为了读一个字段就移动整个 Box，可能让后续操作失去访问权。',
    '再加一个节点，用 while let 迭代求和，比较长链递归和迭代的调用栈深度。',
    `struct Node { n: i32, next: Option<Box<Node>> }
fn sum(node: Option<&Node>) -> i32 {
    match node {
        Some(x) => x.n + 0,
        None => 0,
    }
}
fn pair(a: i32, b: i32) -> i32 {
    let tail = Node { n: b, next: None };
    sum(Some(&Node { n: a, next: Some(Box::new(tail)) }))
}`,
    ['0', 'sum(x.next.as_deref())'],
    '递归累加剩余节点，借用下一项且保留所有权。',
    [['pair(2, 5)', '7'], ['pair(3, -1)', '2'], ['sum(None)', '0']],
    'Box 为什么能打断无限大小的递归布局？',
    ['删除尾节点', '禁止递归', '节点中保存间接指针'], 2,
    '指向已知大小节点的 Box 在父节点中的大小是确定的。',
  ),
  lesson(
    'Deref 与自动解引用', 14,
    'Deref 描述如何通过包装类型取得目标引用。*value 在对应上下文中会使用 deref，函数参数中还会发生解引用强制转换。',
    '将 Title 的 Target 指定为 str 后，可以把 &Title 传给要求 &str 的函数。返回值借自 self，整个过程不需要复制字符串。',
    '实现 Deref 会影响隐式方法查找，适合行为类似指针的包装。只为缩短一次调用就添加它，可能让接口难以理解。',
    '用普通 as_str 方法代替 Deref，比较调用处的变化。若需要修改内部数据，还应了解 DerefMut。',
    `use std::ops::Deref;
struct Title(String);
impl Deref for Title {
    type Target = str;
    fn deref(&self) -> &str { "" }
}
fn chars(text: &str) -> usize { text.chars().count() }
fn size(s: &str) -> usize { chars(&Title(s.into())) }`,
    ['""', '&self.0'],
    '让 deref 借用标题中的真实文本。',
    [['size("书屋")', '2'], ['size("Rust")', '4']],
    'Deref::deref 应返回什么？',
    ['目标的共享引用', '新的 String', '目标的所有权'], 0,
    'Deref 把对包装器的共享借用转换为对目标的共享借用。',
  ),
  lesson(
    'Drop、RAII 与释放时机', 15,
    'RAII 把资源的持有期和对象的生命周期联系起来。Drop 的 drop 方法接收 &mut self，在对象被销毁时执行。文件和锁守卫都可以利用这一机制释放资源。',
    '本例的守卫销毁时会更新它借用的数字。显式调用 std::mem::drop 把所有权交出去，可以提前执行析构并结束独占借用。',
    '不要直接调用析构方法。异常终止等情况也可能跳过析构，必要的持久化操作应当有显式的错误处理。',
    '改用更小的代码块包住守卫，比较块结束自动释放和显式 drop 的效果。',
    `struct Guard<'a>(&'a mut u32);
impl Drop for Guard<'_> {
    fn drop(&mut self) { *self.0 += 1; }
}
fn finish(n: u32) -> u32 {
    let mut value = n;
    let guard = Guard(&mut value);
    let _ = &guard;
    value
}`,
    ['let _ = &guard;', 'drop(guard);'],
    '在读取 value 前销毁 guard，使析构修改可见。',
    [['finish(2)', '3'], ['finish(0)', '1']],
    '为什么 drop(guard) 后原绑定不能再用？',
    ['它转成引用', '它被按值传入并消耗', '它变成常量'], 1,
    'drop 接受所有权，原绑定随后失效。',
  ),
  lesson(
    'Rc 与共享所有权', 14,
    'Rc<T> 允许同一线程中的多个句柄拥有同一个值。Rc::clone 增加强引用计数，底层值在最后一个强引用离开时销毁。',
    'Rc::ptr_eq 可判断两个句柄是否指向同一分配。单纯比较内容相等无法区分各自独立分配的相同值和真正共享的值。',
    'Rc 的计数操作没有跨线程同步，不能直接移交给其他线程。跨线程共享可考虑 Arc。',
    '添加第三个句柄并显式 drop，分别记录强计数。移除其他句柄后再试 Rc::get_mut。',
    `use std::rc::Rc;
fn share(n: i32) -> (bool, usize) {
    let a = Rc::new(n);
    let b = Rc::new(n);
    (Rc::ptr_eq(&a, &b), Rc::strong_count(&a))
}`,
    ['let b = Rc::new(n);', 'let b = Rc::clone(&a);'],
    '让两个句柄共享同一分配，强计数应为 2。',
    [['share(7)', '(true, 2)'], ['share(0)', '(true, 2)']],
    '什么操作增加同一分配的强引用计数？',
    ['借用 &a', 'Rc::downgrade', 'Rc::clone'], 2,
    '克隆强引用会增加拥有者数量，借用和弱引用不会。',
  ),
  lesson(
    'RefCell 与内部可变性', 15,
    'RefCell 在运行时检查借用，即使外层只有共享引用，也能请求内部独占借用。Ref 和 RefMut 守卫记录了借用持续的区间。',
    'try_borrow_mut 在已有冲突时返回错误。先释放读守卫，再申请写权限。写守卫也必须及时销毁，才能把整个内部值取出。',
    'borrow_mut 遇到冲突会 panic。能用 try_borrow_mut 处理冲突时，可以把失败留给调用者。',
    '把 drop(old) 移到更新之后，试用 borrow_mut 代替 try_borrow_mut，比较失败表现。',
    `use std::cell::RefCell;
fn change(n: i32) -> Option<i32> {
    let cell = RefCell::new(n);
    let old = cell.borrow();
    let _ = *old;
    *cell.try_borrow_mut().ok()? += 1;
    Some(cell.into_inner())
}`,
    ['let _ = *old;', 'drop(old);'],
    '申请写权限前释放读守卫，让更新成功。',
    [['change(3)', 'Some(4)'], ['change(-1)', 'Some(0)']],
    '借用冲突时 try_borrow_mut 会怎样？',
    ['返回 Err', '始终等待', '覆盖旧值'], 0,
    '它把暂时无法独占借用的状态作为错误交回。',
  ),
  lesson(
    'Weak 与循环引用', 14,
    '两个节点用 Rc 强引用互相拥有时，外部句柄消失后强计数仍可能大于零。可以用 Weak 表达回指，父节点拥有子节点，子节点只尝试访问父节点。',
    'Rc::downgrade 创建弱引用。upgrade 在底层值仍存在时返回 Some(Rc<T>)，最后一个强引用消失后就会得到 None。',
    '保存升级得到的 Rc 会增加强计数。判断释放时机时要检查有没有临时强引用仍在作用域内。',
    '在释放 owner 之前保存 upgrade 的结果，重复尝试升级。释放保存的结果后再比较一次。',
    `use std::rc::Rc;
fn alive(release: bool) -> bool {
    let owner = Rc::new("书架");
    let link = Rc::downgrade(&owner);
    if release { drop(owner); }
    link.weak_count() > 0 || release
}`,
    ['link.weak_count() > 0 || release', 'link.upgrade().is_some()'],
    '根据升级结果判断被引用的值是否存活。',
    [['alive(true)', 'false'], ['alive(false)', 'true']],
    '弱引用适合表达哪种关系？',
    ['独占锁', '不需要维持值存活的回指', '独立副本'], 1,
    '弱引用支持有条件地访问数据，可以避免用强引用构成拥有环。',
  ),
])

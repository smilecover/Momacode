import { demo, lab, unit } from './project.ts'

export const ch4 = unit(4, '共享状态与并发', '锁、版本冲突和阻塞任务', [
  lab('manage 和 State 的类型匹配', 17,
    'Vue 的 ref 属于当前页面，刷新后重新初始化。Rust 端由 Builder::manage 注册的值随当前应用实例存活，可以供多个命令访问。通过 tauri::State 注入时，前端不用传这个参数。',
    '状态按具体 Rust 类型索引。这里使用自定义 Limits 封装每日上限，让编译器区分不同配置。需要两份相同基础类型的配置时，用两个有意义的包装类型区分。',
    'State<Limits> 与 State<u32> 查找不同的值。即使结构体内部只有一个数字，注册与提取的最外层类型也要一致。',
    demo(`struct Limits(u32);

#[tauri::command]
fn limit(config: tauri::State<'_, «u32⇒Limits»>) -> u32 {
    «*config⇒config.0»
}`, `print(await invoke('limit'))`, { setup: '        .manage(Limits(45))' }),
    '按注册类型注入 Limits，再读取它的第一个字段。',
    '点击后返回 45。前端没有自行传入任何配置参数。',
    '增加每日复习上限与新学上限两个包装类型，用两个命令读取各自的配置。',
    '刷新页面后宿主里的配置通常会怎样？', ['同一应用实例仍持有配置', '跟随 ref 归零', '写入系统注册表'], 0,
    '状态由宿主管理，页面刷新与整个进程退出有不同的生命周期。'),
  lab('Mutex 保护读改写', 18,
    '多个窗口可以同时发请求。若把读取计数和写回拆成两条命令，两边都可能读到同一个旧值。把完整的读改写放入一个宿主操作，在临界区内用同一把锁保护。',
    'State 提供共享引用，Mutex 提供内部可变性。lock 返回守卫，守卫离开作用域自动解锁。用 map_err 把锁中毒转换为明确错误，用 checked_add 为溢出定义失败语义。',
    '临界区里不要做耗时渲染或等待另一个需要同一把锁的操作。返回值应是快照，不应把锁守卫交给界面。',
    demo(`use std::sync::Mutex;

#[tauri::command]
fn increment(n: tauri::State<'_, Mutex<u32>>) -> Result<u32, String> {
    let mut value = n.lock().map_err(|_| "busy")?;
    let next = value.checked_add(1).ok_or("overflow")?;
    «let _ = next;⇒*value = next;»
    Ok(*value)
}`, `const values = await Promise.all([invoke<number>('increment'), invoke<number>('increment')])
print(values.sort((a, b) => a - b))`, { setup: '        .manage(Mutex::new(0u32))' }),
    '在锁守卫释放前把计算出的 next 写回计数器。',
    '首次点击得到 [1,2]，再次点击得到 [3,4]，刷新页面后数字继续累加。',
    '将锁内的改动改成每次加 2，写一个接近 u32 上限的单元测试。',
    '为什么只在前端维护两个窗口的计数有风险？', ['Vue 不能计算数字', 'Rust 不允许共享状态', '两次写回可能基于同一份旧值'], 2,
    '一次受保护的宿主操作可以把读、检查和写放在一起。'),
  lab('乐观并发与过期版本', 20,
    '锁可以保证写入串行，却无法判断用户编辑时看到的内容是否过期。为文档附加 revision，提交时同时带上读取时的版本。宿主在同一临界区里比较版本、应用改动并递增版本。',
    '旧版本提交应返回冲突，让界面保留草稿并加载新快照。是否覆盖需要用户明确决定。用两个基于相同版本的提交模拟两个编辑窗口，无需真的启动两份进程。',
    '比较和提交之间释放锁会重新引入竞争。多个独立进程各有自己的 Mutex，共享文件时还需要进程级协调或数据库事务。',
    demo(`use std::sync::Mutex;
type Doc = Mutex<(u32, String)>;

#[tauri::command]
fn version(doc: tauri::State<'_, Doc>) -> Result<u32, String> {
    Ok(doc.lock().map_err(|_| "lock")?.0)
}

#[tauri::command]
fn edit(doc: tauri::State<'_, Doc>, base: u32, text: String) -> Result<u32, String> {
    let mut d = doc.lock().map_err(|_| "lock")?;
    if «false⇒base != d.0» { return Err("conflict".into()); }
    d.0 = d.0.checked_add(1).ok_or("overflow")?;
    d.1 = text;
    Ok(d.0)
}`, `const base = await invoke<number>('version')
print(await invoke('edit', { base, text: 'A' }))
try { await invoke('edit', { base, text: 'B' }) }
catch (e) { print(e) }`, { setup: '        .manage(Mutex::new((0u32, String::new())))' }),
    '拒绝基于过期版本的覆盖请求。',
    '首次运行输出版本 1 以及 conflict，第二份编辑不会覆盖第一份。',
    '让错误带上当前版本和当前内容。设计一个同时展示本地草稿与远端快照的冲突页。',
    '已有互斥锁，为什么还需要版本号？', ['提升浮点精度', '识别锁外已编辑很久的旧草稿', '加快磁盘速度'], 1,
    '锁只知道执行顺序，版本还能表达提交基于哪次读取。'),
  lab('async 与阻塞线程池', 20,
    '普通同步命令若做长计算，可能阻塞主线程。async fn 能在等待时让出执行权，但函数体中的同步计算仍会持续占用执行它的线程。对耗时同步库调用可以使用 spawn_blocking。',
    '例子把求和放入阻塞线程池。move 把拥有所有权的数据送入闭包。await 等待任务句柄，外层错误表示任务未正常结束，内层才是业务结果。输入有上限，避免一次请求占用过多资源。',
    '不要把借来的 State 守卫移入需要长期存活的闭包。高并发重计算还需要限制任务数，阻塞线程池没有替你制定业务配额。',
    demo(`#[tauri::command]
async fn sum_to(n: u32) -> Result<u64, String> {
    if n > 1_000_000 { return Err("too large".into()); }
    let job = tauri::async_runtime::«spawn⇒spawn_blocking»(move || {
        (1..=u64::from(n)).sum::<u64>()
    });
    job.await.map_err(|_| "worker failed".into())
}`, `print(await invoke('sum_to', { n: 1000 }))`),
    '将同步闭包提交到阻塞线程池，保持任务失败映射。',
    '输入 1000 得到 500500。超过一百万时宿主在创建任务之前拒绝。',
    '将计算替换为固定数量文件的解析，设计并发上限，并区分读取错误与任务异常结束。',
    '给同步计算套上 async fn 会自动变成非阻塞算法吗？', ['不会，计算仍占用执行线程', '会，所有循环分帧处理', '会自动切换到 GPU'], 0,
    '异步调度只有在可让出时才能切换任务，阻塞工作需要隔离。'),
  lab('锁的作用域与 await', 19,
    '标准 Mutex 很适合短小、没有等待的临界区。跨越 await 保留守卫可能让 Future 无法在线程间移动，还会迫使其他请求一直等待。用明确的代码块划定锁的生命周期。',
    '先在锁内复制字符串快照，离开代码块后将快照交给任务。结果代表读取时刻的状态，若完成时还要写回，请再检查版本。只有资源本身必须跨异步调用独占时，才考虑异步互斥锁。',
    '对 String 调用 clone 得到拥有所有权的文本，而直接保存对守卫的引用会把借用延长到等待点。',
    demo(`use std::sync::Mutex;

#[tauri::command]
async fn normalized(title: tauri::State<'_, Mutex<String>>) -> Result<String, String> {
    let text = {
        let guard = title.lock().map_err(|_| "lock")?;
        «guard⇒guard.clone()»
    };
    tauri::async_runtime::spawn_blocking(move || text.trim().to_uppercase())
        .await.map_err(|_| "worker failed".into())
}`, `print(await invoke('normalized'))`, { setup: '        .manage(Mutex::new(String::from("  tauri  ")))' }),
    '传递独立字符串快照，让锁守卫在 await 之前释放。',
    '后台处理文本，界面显示 TAURI。原始状态仍保存带空格的小写文本。',
    '在锁内同时取出版本和内容。计算结束后再取一次版本，决定是否接受计算结果。',
    '复制快照的代价是什么？', ['会一直持锁', '一定会损坏原文', '额外复制成本且结果可能过期'], 2,
    '快照缩短锁占用时间，但必须明确数据对应的时刻。'),
])

import { demo, lab, unit } from './project.ts'

export const ch10 = unit(10, '测试与性能分析', '自动测试、模拟调用和故障定位', [
  lab('测试纯业务规则', 18,
    '先把计算和系统副作用拆开。纯函数只接受值和返回结果，命令负责取状态、处理协议与错误映射。这样测试不依赖窗口、网络和操作系统对话框，失败时可以直接定位业务分支。',
    '练习把复习分数的合法区间定义为 0 到 100，使用带符号整数覆盖负数输入。有效边界本身与紧邻边界的无效输入都要测试。运行 cargo test --manifest-path src-tauri/Cargo.toml 查看断言。',
    '不要为了让错误实现通过而放宽断言。先确认需求，再把复现输入固定成可以重复运行的回归用例。',
    demo(`fn valid(score: i32) -> bool {
    («1⇒0»..=100).contains(&score)
}

#[tauri::command]
fn grade(score: i32) -> bool { valid(score) }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn endpoints() {
        assert!(valid(0));
        assert!(valid(100));
        assert!(!valid(-1));
        assert!(!valid(101));
    }
}`, `print(await invoke('grade', { score: 0 }))`),
    '将 0 纳入有效区间，先看失败测试再改正实现。',
    '测试 endpoints 通过。应用输入 0 返回 true，-1 和 101 仍无效。',
    '为同一个函数加入所有整数边界和随机采样，思考如何用更简单的规范表达式作为对照。',
    '为什么先分离纯逻辑？', ['测试能自动修复错误', '不必处理任何错误', '无需启动 WebView 就能验证规则'], 2,
    '最小测试单元减少了环境变量，失败原因更集中。'),
  lab('前端 mockIPC 与清理', 18,
    '测试错误提示和空状态时，可以在普通浏览器中用 @tauri-apps/api/mocks 的 mockIPC 拦截前端调用。按命令名校验请求，给出固定返回值，从而让界面测试稳定可复现。',
    '本节请用 pnpm dev 打开浏览器。原生窗口直接输出提醒，避免覆盖真实桥接。测试完成后必须 clearMocks，防止下一个测试沿用同一全局实现。对不认识的命令显式抛错。',
    '前端模拟只能证明前端如何发送和消费结果，无法证明 Rust 真的注册了命令，也不能代替平台权限测试。',
    demo('', `if (isTauri()) { print('请用浏览器运行此实验'); return }
mockIPC((name) => {
  if (name === 'review_total') return 12
  throw Error('unexpected command')
})
try {
  print(await invoke<number>('«review_count⇒review_total»'))
} finally {
  «// clean up⇒clearMocks()»
}`, { imports: "import { isTauri } from '@tauri-apps/api/core'\nimport { mockIPC, clearMocks } from '@tauri-apps/api/mocks'" }),
    '在普通浏览器中匹配模拟命令名，确保清理始终执行。',
    '用 Vite 页面点击按钮得到 12。原生应用提示切换到浏览器。',
    '让 mock 返回一个拒绝的 Promise，验证错误提示出现且能再次点击。检查清理是否在异常分支执行。',
    'mockIPC 能验证 Rust 的权限配置吗？', ['不能，需要宿主集成测试', '能，自动检查所有能力', '只要返回数字就能'], 0,
    '模拟请求没有经过真实的宿主授权和数据解码。'),
  lab('MockRuntime 与状态装配', 20,
    '除了测试纯逻辑，还需要确认应用状态能正确注册与提取。Tauri 的 test 特性提供 mock_app 与模拟运行时。把初始化函数写成接受通用 Manager 的函数，就能同时服务于真实应用和测试。',
    '先在应用中调用 install，再用 try_state 读取。重复注册应报告失败且不能覆盖原来的值。示例把测试特性放入开发依赖，正常发行不需要模拟窗口。框架测试接口可能随版本调整，升级后应重跑。',
    '模拟运行时与系统 WebView 的窗口、权限及插件环境并不完全相同。最终仍要在目标平台运行打包产物。',
    (() => {
      const files = demo(`use tauri::Manager;

fn install<R: tauri::Runtime>(app: &impl Manager<R>) -> bool {
    app.manage(«10u32⇒25u32»)
}

#[tauri::command]
fn value(v: tauri::State<'_, u32>) -> u32 { *v }

#[test]
fn registration() {
    let app = tauri::test::mock_app();
    assert!(install(&app));
    assert!(!install(&app));
    assert_eq!(*app.try_state::<u32>().unwrap(), 25);
}`, "print(await invoke('value'))", {
        setup: '        .setup(|app| { install(app); Ok(()) })',
      })
      files['src-tauri/Cargo.toml'] += '\n\n[dev-dependencies]\ntauri = { version = "2", features = ["test"] }'
      return files
    })(),
    '修正安装时的初始状态，保持重复注册测试不变。',
    '从工程根目录运行 cargo test --manifest-path src-tauri/Cargo.toml，registration 通过。应用读取 25。',
    '将 u32 换为专用结构体，再让启动钩子对重复安装返回可诊断的错误。',
    '重复 manage 相同类型会怎样？', ['返回 false，已有值保留', '自动覆盖并追加副本', '重新启动应用'], 0,
    '类型索引只保留一份管理状态，显式检查返回值有助于发现装配错误。'),
  lab('关联日志与错误定位', 17,
    '同一时刻多个命令并行执行时，只看一条“失败”很难还原用户操作。为每次调用生成请求 ID，在前端发起、宿主进入、结果返回三处记录相同 ID。不要把完整正文或敏感数据写入日志。',
    '排查时先确认 Vue 是否触发，再看宿主终端是否出现进入日志。没有进入命令就检查参数形状、授权与注册。已有进入记录再排查具体业务错误。这里只在开发终端演示，发行环境应规划日志级别、轮换和保留期限。',
    '请求 ID 是关联信息，不应作为用户身份或授权依据。来自外部的数据写日志前要限制长度并避免伪造多行日志。',
    demo(`#[tauri::command]
fn trace(request_id: u32) -> u32 {
    eprintln!("trace start id={request_id}");
    «0⇒request_id»
}`, `const requestId = 42
print('start ' + requestId)
const reply = await invoke<number>('trace', { requestId })
if (reply !== requestId) throw Error('id mismatch')
print('done ' + reply)`),
    '让响应携带原请求 ID，与开始日志对应。',
    '窗口显示 start 42 和 done 42，开发终端中出现 trace start id=42。',
    '并行发起两个不同的 ID，让一条请求失败。验证可以独立追踪两条路径。',
    '宿主的入口日志从未出现时应先查哪里？', ['窗口配色', '命令结束后的动画', '调用名称、参数、权限与注册'], 2,
    '调用可能在分发前就失败，先确定消息是否跨过边界。'),
  lab('测量 IPC 与批处理', 19,
    '一次操作的用户等待时间包含序列化、跨进程调度、Rust 运算、反序列化和视图更新。只测 Rust 函数体无法反映完整路径。performance.now 在前端围住 await 可以捕获调用往返时间。',
    '逐条提交适合需要及时交互的情况。批量提交减少往返次数，但一次载荷、失败重试和延迟都会变大。练习将固定样本组成一批，先校验输出等价再比较性能。这里计时不包含后续 DOM 绘制。',
    '调试日志和冷启动容易干扰结果。用相同机器、相同数据、相同构建模式预热后多次记录中位数和高分位，避免用单次数字承诺收益。',
    demo(`#[tauri::command]
fn total(values: Vec<u32>) -> Result<u64, String> {
    if values.len() > 100 { return Err("batch too large".into()); }
    Ok(values.into_iter().map(u64::from).sum())
}`, `const values = Array.from({ length: 100 }, (_, i) => i + 1)
const start = performance.now()
let sum = 0
const size = «1⇒100»
for (let i = 0; i < values.length; i += size) {
  sum += await invoke<number>('total', { values: values.slice(i, i + size) })
}
print({ sum, ms: performance.now() - start })`),
    '把每次提交一项改成一次提交 100 项，保持结果不变。',
    '总和都是 5050，调用次数从 100 次降到 1 次，用时因环境变化。',
    '测试批大小 5、10、25 和 100。让某批失败，设计只重试该批而不重复计入总和的方案。',
    '为什么需要先检查两种方案的总和？', ['总和决定窗口高度', '确认测量的是等价工作', '保证每次用时相等'], 1,
    '减少了实际计算内容的“提速”无法代表等价优化。'),
])

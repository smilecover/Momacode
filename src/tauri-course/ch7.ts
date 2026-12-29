import { demo, lab, unit } from './project.ts'

export const ch7 = unit(7, '权限与信任边界', 'Capability、Scope 和内容安全策略', [
  lab('从 API 反推最小权限', 18,
    '前端对 Tauri 核心和插件 API 的调用受到能力系统约束。Capability 描述哪些窗口或 WebView 可以使用一组权限，Permission 描述允许或拒绝的具体操作。先列出页面实际调用，再逐项授权。',
    '练习在 app.security.capabilities 中内联配置。core:window:allow-title 允许查询窗口标题，而 setTitle 需要独立的 allow-set-title。构建时生成的 gen/schemas 可帮助核对当前版本权限标识。',
    '权限不足时先看被拒绝的 API、调用来源与窗口标签。不要为一次操作给所有窗口加入所有插件默认权限。配置变化后重新启动宿主再验证。',
    demo('', 'const w = getCurrentWindow()\nawait w.setTitle("Review")\nprint(await w.title())', {
      imports: "import { getCurrentWindow } from '@tauri-apps/api/window'",
      permissions: ['core:window:allow-title', 'core:window:«allow-inner-size⇒allow-set-title»'],
    }),
    '保留读取标题的权限，把无关尺寸查询权限换成设置标题权限。',
    '单击后原生标题改成 Review，界面也打印 Review。',
    '依次移除读取和设置权限，记录两个失败点。观察设置成功但读取失败时窗口标题是否已经改变。',
    '为什么只允许读取标题仍无法修改？', ['JS 不能改变窗口', '查询和修改属于不同命令', '窗口名必须等于标题'], 1,
    '能力授权可以细分到单个命令，读取并不自动授予写入。'),
  lab('窗口匹配与能力合并', 19,
    'Capability 的 windows 按窗口标签匹配。在多页面应用中，帮助页和编辑器通常需要不同能力。当同一窗口被多份能力覆盖时，实际授权要综合考虑，不能只检查最窄的那一份。',
    '此例主页面查询标题，帮助页只展示静态内容。将权限只授予 main。真实项目还可以在 capabilities 目录中拆分文件，显式配置启用的能力清单，使用 platforms 限制生效平台。',
    '本地页面和外部站点的信任级别不同。尽量保持远程页面无本地能力，避免用宽泛来源或窗口通配符代替清晰的角色划分。',
    demo('', 'print(await getCurrentWindow().title())', {
      imports: "import { getCurrentWindow } from '@tauri-apps/api/window'",
      security: { capabilities: [{ identifier: 'reader', windows: ['«help⇒main»'], permissions: ['core:window:allow-title'] }] },
    }),
    '将只读权限绑定到配置中真正调用 API 的 main 窗口。',
    '点击按钮能读到 MomaLab。切换为不匹配的标签后，请求被拒绝。',
    '为不同窗口画一个操作矩阵，检查是否有其他 capability 把写操作意外授予只读页。',
    '同一窗口命中多个能力时，该怎样审查？', ['审查所有命中的能力及拒绝规则', '只看文件名最短的一份', '只看最后一行'], 0,
    '多份能力可以共同影响同一窗口的最终权限。'),
  lab('应用命令与 AppManifest', 21,
    '核心 API、插件命令和你注册的应用命令是不同层。Tauri 2 默认允许应用窗口调用注册的自定义命令。单独缩小 core 权限并不能限制自己的业务命令。可通过 tauri_build::AppManifest 声明应用命令，再由能力系统授权。',
    '打开 build.rs。commands 列出 score，构建阶段为它生成 allow-score 与 deny-score 权限。运行时还需要 invoke_handler 注册处理函数。这两处各有职责，授权和注册不能互相替代。',
    '即便限制了调用窗口，业务命令内部仍应检查输入与资源归属。隐藏按钮只能改善交互，不能承担授权职责。',
    demo(`#[tauri::command]
fn score() -> u32 { 88 }`, "print(await invoke('score'))", {
      permissions: ['«deny-score⇒allow-score»'],
      extra: { 'src-tauri/build.rs': `fn main() {
    let manifest = tauri_build::AppManifest::new().commands(&["score"]);
    let attrs = tauri_build::Attributes::new().app_manifest(manifest);
    tauri_build::try_build(attrs).expect("build permissions");
}` },
    }),
    '在现有 AppManifest 下，将主窗口的 score 权限从拒绝切换为允许。',
    '初始版本请求被拒绝。修改后重新构建，点击得到 88。',
    '保留权限但移除运行时注册，再保留注册却不授权，比较两个失败阶段的提示。',
    '哪个文件在本例中生成应用命令权限？', ['src/App.vue', 'index.html', 'src-tauri/build.rs'], 2,
    '构建脚本用 AppManifest 描述命令，运行时处理器仍在 lib.rs 注册。'),
  lab('命令范围与拒绝优先', 22,
    '允许读取卡组不等于允许读取任意卡组。Scope 用数据细化命令的操作范围。Tauri 提供解析后的 CommandScope，应用自己的命令需要主动落实校验。这里用一个不可变的卡组编号演示。',
    '读取前先确定编号出现在允许列表，再排除明确拒绝的编号。空允许列表在本例中表示没有可读对象。2 同时出现在两份列表里，最终仍然不可读。检查应在任何数据返回之前完成。',
    '前端传来的角色名和授权范围不可信。使用宿主注入的策略，未命中或解析异常时保持保守结果。',
    demo(`#[derive(Debug, serde::Deserialize)]
struct Deck { id: u32 }

#[tauri::command]
fn read(scope: tauri::ipc::CommandScope<Deck>, id: u32) -> Result<String, String> {
    let allowed = scope.allows().iter().any(|d| d.id == id);
    let denied = scope.denies().iter().any(|d| d.id == id);
    if «!allowed⇒!allowed || denied» { return Err("not allowed".into()); }
    Ok(format!("deck {id}"))
}`, `for (const id of [1, 2, 3]) {
  try { print(await invoke('read', { id })) }
  catch (error) { print(error) }
}`, {
      permissions: [{ identifier: 'allow-read', allow: [{id:1},{id:2}], deny: [{id:2}] }],
      extra: { 'src-tauri/build.rs': `fn main() {
    let manifest = tauri_build::AppManifest::new().commands(&["read"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest)).unwrap();
}` },
    }),
    '同时校验不在允许列表与命中拒绝列表两种失败场景。',
    '只有编号 1 返回 deck 1。编号 2 被显式拒绝，编号 3 未获授权。',
    '把策略判断提取成纯函数，用空列表、仅允许、仅拒绝、两者命中四类输入编写回归测试。',
    '自定义命令声明 scope 后谁负责运用具体规则？', ['命令实现或它调用的授权层', '页面按钮的 CSS', 'Vite'], 0,
    '框架传入范围，业务资源的语义仍需要开发者明确检查。'),
  lab('CSP 与本地内容展示', 20,
    '内容安全策略约束 WebView 可以加载哪些脚本、样式和连接资源。Capability 约束原生调用。两层分别管理不同风险。应用展示笔记时优先使用 Vue 文本插值，保留原始文字而不把它解析为 HTML。',
    '本例把允许的连接来源缩小到本地资源和 Tauri IPC。开发时 Vite 的热更新还可能需要相应开发策略，实际应构建发行资源，在无开发服务器的环境检查控制台。Tauri 会对打包资源应用相应安全处理。',
    '放开所有连接来源不是调试的必要步骤。检查具体被拒绝的指令和资源，分别处理开发与发行配置。CSP 也不会替你校验 Rust 的路径参数。',
    demo(`#[tauri::command]
fn note() -> String { "<b>Qt</b>".into() }`, "print(await invoke('note'))", {
      security: { csp: { 'default-src': "'self'", 'connect-src': "«*⇒'self' ipc: http://ipc.localhost»" } },
    }),
    '将 connect-src 从任意来源收紧到自身、ipc: 与 http://ipc.localhost。',
    '构建后点击按钮，界面显示包含尖括号的文本，Qt 不会被解析为加粗标签。',
    '在 pnpm tauri build --no-bundle 生成的程序里检查实际输出，列出应用仍需要的网络目的地，逐项评估必要性。',
    '限制 WebView 网络来源应优先查看哪一层？', ['CSP 的 connect-src', 'Rust 的结构体字段命名', '窗口宽度'], 0,
    '网络资源策略与原生权限需要分别审查。'),
])

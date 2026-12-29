import { demo, lab, unit } from './project.ts'

export const ch1 = unit(1, '搭建 Tauri 工程', '从工具链到第一个原生窗口', [
  lab('先跑通桌面开发环境', 15,
    '先学过 Vue 的 ref、TypeScript 的 Promise 和 Rust 的 Result 会更顺手。课程使用 Tauri 2、Vue 3、Vite 与 Rust。推荐 Node.js 24、pnpm、稳定版 Rust。Windows 安装 MSVC C++ 构建工具、Windows SDK 和 WebView2，macOS 准备 Xcode 命令行工具，Linux 需匹配发行版的 WebKitGTK 4.1 开发依赖。',
    '解压工程，在含 package.json 的目录运行 pnpm install 和 pnpm tauri info，核对 CLI、Rust 与系统依赖。pnpm dev 仅启动 Vite，pnpm tauri dev 才会编译宿主并打开应用。点击「运行实验」，用 isTauri 判断当前上下文。',
    '前端能打开只能证明 Vite 正常。链接器缺失先检查工具链，空白窗口再检查前端地址、端口和浏览器控制台。',
    demo('', `const place = isTauri() ? «'browser'⇒'native'» : 'browser'
print(place)`, { imports: "import { isTauri } from '@tauri-apps/api/core'" }),
    '修正三元表达式，让宿主环境显示 native，普通浏览器显示 browser。',
    '在 Tauri 窗口点击按钮输出 native，用浏览器打开同一开发地址则输出 browser。',
    '从零开始时可用 pnpm create tauri-app 建立 Vue + TypeScript 模板，对比两个工程的 src 和 src-tauri。',
    '哪个命令启动桌面开发窗口？', ['pnpm dev', 'pnpm tauri dev', 'pnpm install'], 1,
    'CLI 按配置启动前端服务并构建 Rust 应用，单独运行 Vite 只提供网页。'),
  lab('WebView 与 Rust 的分工', 16,
    'Tauri 在系统 WebView 中运行网页，在 Rust 核心进程管理窗口、状态与系统能力。Windows 使用 WebView2，macOS 使用 WKWebView，Linux 使用 WebKitGTK。相同的前端代码仍要跨内核测试。',
    '跟着按钮读源文件。App.vue 调用 run.ts 中的 run，invoke 将消息交给宿主，Rust 根据注册表找到 platform，结果序列化回前端并写进响应式数组。浏览器没有这条宿主通信通道。',
    '不要在 WebView 里假设存在 Node.js 的 fs 或原生 Rust 对象。界面收到的对象通常是序列化后的值，修改它不会直接更新宿主。',
    demo(`#[tauri::command]
fn platform() -> &'static str {
    std::env::consts::OS
}`, `const os = await invoke<string>('«system⇒platform»')
print('Rust host: ' + os)`),
    '修正请求中的命令名，让它与 Rust 注册的 platform 一致。',
    '在 Windows 宿主中输出 Rust host: windows，其他系统显示对应的目标系统名。',
    '在浏览器与原生窗口分别查看开发者工具，再给 Rust 函数增加 eprintln，确定两种日志各出现在哪里。',
    '点击后实际读取目标系统名的是哪一侧？', ['Vue 模板', 'Rust 命令', 'CSS 样式'], 1,
    'invoke 负责传递请求，目标系统名由编译进宿主的 Rust 逻辑提供。'),
  lab('配置开发服务与发行资源', 18,
    '打开 tauri.conf.json 的 build 对象。beforeDevCommand 启动前端服务，devUrl 是窗口要加载的地址。Vite 的 strictPort 让端口冲突直接报告，防止悄悄换端口后窗口仍在访问旧地址。',
    '正式构建运行 beforeBuildCommand，再按 frontendDist 收集静态文件。路径相对 src-tauri 中的配置文件，Vite 默认输出项目根目录的 dist。两条流程共享代码，但排查入口不同。',
    '把开发服务器地址写进发行资源配置会让安装版依赖另一台服务器。开发能打开而发行白屏时还应核对资源路径和前端路由。',
    (() => {
      const files = demo('', 'print("ready")')
      const key = 'src-tauri/tauri.conf.json'
      files[key] = files[key].replace('1420', '«1419⇒1420»').replace('../dist', '«../build⇒../dist»')
      return files
    })(),
    '对照 vite.config.ts，把开发端口设为 1420，把发行目录设为 ../dist。',
    '开发窗口能连接 Vite。运行 pnpm tauri build --no-bundle 后，关闭 Vite，独立应用仍能输出 ready。',
    '先运行 pnpm build，在 dist 找到 index.html 与带哈希的资源，再对照构建日志确认执行顺序。',
    '安装后的资源来自哪个配置项？', ['frontendDist', 'devUrl', 'strictPort'], 0,
    'devUrl 用于开发，frontendDist 决定本地发行资源来源。'),
  lab('双入口与构建脚本', 17,
    '桌面从 src-tauri/src/main.rs 进入，调用库中的 run。Cargo.toml 的 lib.name 决定可引用的库名。lib.rs 上的 cfg_attr 为移动目标加上入口属性，桌面和移动端因此能共用初始化代码。',
    'build.rs 在编译应用前执行 tauri_build::build，处理配置、权限等构建输入。generate_context! 在编译期生成运行所需的上下文。Builder 串起插件、状态和处理器，最后 run 接管事件循环。',
    '不要把所有逻辑塞进仅供桌面使用的 main.rs，也不要把编译期构建脚本当成每次用户启动时会执行的函数。',
    demo('', 'print("shared entry")', {
      extra: { 'src-tauri/src/main.rs': `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    «app_lib⇒lab_lib»::run()
}` },
    }),
    '查阅 Cargo.toml 的 lib.name，修正桌面入口引用。',
    'Rust 找到 lab_lib 的 run 函数，窗口启动，点击按钮显示 shared entry。',
    '在 build.rs 和库的 run 中分别添加日志，比较重新构建与直接双击已编译程序的差异。',
    '把可复用应用初始化写在哪里？', ['index.html', '仅写在 build.rs', '库的 run 函数'], 2,
    '桌面可调用库函数，移动端也能借助入口属性复用它。'),
  lab('setup、Manager 与窗口标识', 17,
    'setup 是宿主初始化钩子。app 提供应用级访问入口，Manager trait 提供按标签查找窗口、获取路径和管理状态等方法。窗口 label 是程序中的稳定标识，标题则面向用户。',
    '本例在配置中声明 main 窗口，在 setup 查找它并设置标题。查找返回 Option，因为该标签可能不存在。通过 ok_or 和问号把启动必须满足的条件转成可报告的错误。',
    '窗口已经创建不代表 Vue 已挂载。依赖前端监听的首条消息应等前端主动请求，初始化钩子也不宜执行长时间阻塞任务。',
    demo('', `print('setup complete')`, { setup: `        .setup(|app| {
            use tauri::Manager;
            let win = app.get_webview_window("«MomaLab⇒main»")
                .ok_or("missing main window")?;
            win.set_title("Studio · Ready")?;
            Ok(())
        })` }),
    '将标题查找改为使用配置中的窗口标签。初始代码会主动报告缺少窗口。',
    '应用启动时标题变成 Studio · Ready，按钮可输出 setup complete。',
    '只改配置的 title 而保留 label。观察 setup 完成后哪个标题最终生效。',
    '为什么窗口查找需要处理 None？', ['标题必须包含数字', '给定标签的窗口可能不存在', 'Rust 不支持字符串'], 1,
    '窗口可能尚未创建、已经被销毁，或标签与查询不匹配。'),
])

import { demo, lab, unit } from './project.ts'

export const ch11 = unit(11, '跨平台与发布', 'Windows、Android、签名与更新', [
  lab('条件编译与移动入口', 18,
    '跨平台设计先分清可共享的领域逻辑和依赖平台的适配代码。数据结构、校验和大部分命令可以放进 lib.rs。原生菜单、托盘等桌面功能放在 cfg(desktop) 下，移动端可由页面触发相同业务操作。',
    '#[cfg] 会在编译时排除不适用的代码，cfg! 只是生成布尔值，普通 if 两边仍需通过类型检查。Tauri 的构建脚本建立 desktop 和 mobile 条件，cfg_attr(mobile, tauri::mobile_entry_point) 负责移动入口。',
    '仅在前端隐藏菜单不会阻止后端编译不支持的 API。平台专属 Cargo 依赖也应使用对应目标条件。',
    demo(`#[tauri::command]
fn environment() -> &'static str {
    #[cfg(desktop)]
    { "«mobile⇒desktop»" }
    #[cfg(mobile)]
    { "«desktop⇒mobile»" }
}`, `print(await invoke('environment'))`),
    '对齐两个条件编译分支的返回值。',
    '在 Windows、macOS 和 Linux 桌面目标显示 desktop，移动目标显示 mobile。',
    '把第 6 章的菜单装配拆到带 cfg(desktop) 的函数。对设备端做一次目标检查，确保引用也被隔离。',
    '何时需要 #[cfg] 而非普通 if？', ['只想切换文字颜色', '需要把字符串转数字', '不支持的平台根本没有对应类型'], 2,
    '条件编译可以把目标不支持的代码从编译单元排除。'),
  lab('Windows 安装包与 WebView2', 19,
    '先运行 pnpm tauri build --no-bundle 验证发行程序，再用 pnpm tauri build --bundles nsis 生成安装器。NSIS 常见产物是 setup.exe，WiX 对应 MSI。前端 dist、单独的应用程序和安装包分别解决不同阶段的问题。',
    'Tauri 可以合并 tauri.windows.conf.json 覆盖公共配置。本例只在 Windows 修改 NSIS 安装模式和语言。当前用户安装便于无需全机变更的场景。发布时还要评估 WebView2 运行库获取方式以及离线机器的安装条件。',
    '程序能在开发机运行不能证明干净系统上可安装。用隔离测试机验证首次安装、覆盖升级、保留数据与卸载。面向用户分发前安排 Windows 代码签名。',
    demo('', "print('Windows release')", { extra: {
      'src-tauri/tauri.windows.conf.json': `{
  "bundle": {
    "targets": ["nsis"],
    "windows": {
      "nsis": {
        "installMode": "«both⇒currentUser»",
        "languages": ["SimpChinese", "English"]
      }
    }
  }
}`,
    } }),
    '把安装范围限定为当前用户。用 Windows 目标验证这一配置。',
    '构建后可在 release/bundle/nsis 下找到安装包，向导按当前用户范围安装。点击应用中的按钮可看到 Windows release。',
    '对比 bootstrapper 与离线运行库部署的体积和联网需求，设计一套没有网络时的验收流程。',
    '哪个文件适合只覆盖 Windows 打包设置？', ['tauri.windows.conf.json', 'src/App.vue', 'index.html'], 0,
    '平台配置和公共配置合并后生效，避免让平台专属选项散落到业务代码。'),
  lab('Android 开发与设备连接', 20,
    '准备 Android Studio、匹配项目的 SDK、NDK 和 JDK，以及对应的 Rust 目标。核对 JAVA_HOME、ANDROID_HOME、NDK_HOME。在工程根目录首次运行 pnpm tauri android init，再用 pnpm tauri android dev 启动选定设备。',
    '设备里的 localhost 指向设备自身。Tauri CLI 可通过 TAURI_DEV_HOST 提供开发主机地址。示例让 Vite 使用该值，并把 HMR 指向同一主机。检查设备连接、端口、可信局域网与防火墙，再排查 Vue 的挂载错误。',
    '只在可信开发网络中提供开发服务。不要将开发主机地址固化到发行资源。重新初始化前先保存原生工程中的签名、权限和平台定制。',
    (() => {
      const files = demo('', "print('Mobile preview')")
      files['vite.config.ts'] = files['vite.config.ts']
        .replace('host || false', '«false⇒host || false»')
        .replace("host, port: 1421", "host: «'localhost'⇒host», port: 1421")
      return files
    })(),
    '让 Vite 监听 CLI 提供的开发主机，同时修正 HMR 主机，保留桌面回退。',
    '未提供设备地址时仍能桌面开发。连接配置正确的 Android 设备后，修改页面文字可以触发热更新。',
    '在竖屏、横屏、软键盘打开和后台恢复时测试表单，记录哪些状态需在进入后台前持久化。',
    '设备能加载首屏，编辑后却没有更新，应优先检查什么？', ['安装包显示名称', 'HMR WebSocket 的主机与端口', '应用图标'], 1,
    '首次加载使用网页请求，热更新还依赖独立连接。'),
  lab('APK、AAB 与升级身份', 20,
    'pnpm tauri android build --apk 生成适合直接安装的 APK，--aab 面向应用包分发。核对目标 ABI、最低系统版本和实际设备，调试包与发行包的签名与行为可能不同。',
    'identifier 决定 Android 应用身份的一部分，version 是可读版本，versionCode 用于升级排序。版本代码必须沿同一分发渠道保持递增。用 apksigner verify 检查最终 APK，在测试设备上覆盖旧版并检查用户数据。',
    '签名文件、密码及包含它们的配置不应提交到仓库。测试证书与正式证书不同可能无法直接覆盖安装，正式发布要管理好签名和备份。',
    demo('', "print('Android build')", {
      bundle: { android: { minSdkVersion: 24, versionCode: 101 } },
      extra: { 'src-tauri/tauri.android.conf.json': `{
  "version": "0.1.1",
  "bundle": {
    "android": { "versionCode": «100⇒102» }
  }
}` },
    }),
    '旧版本代码为 101，将 Android 覆盖配置中的新版本代码设为 102。',
    'Android 目标构建后检查清单，可读版本为 0.1.1，版本代码为 102。桌面仍使用公共配置。',
    '列出覆盖安装检查表，逐项核对应用标识、签名证书、版本代码与保留的学习进度。',
    '只提高 version 名称就能保证升级吗？', ['可以，名称决定全部行为', '还要核对实际版本代码与签名身份', '只要 APK 体积更大即可'], 1,
    'Android 升级还取决于应用身份、签名兼容性和版本代码等条件。'),
  lab('更新元数据与发布流水线', 22,
    '桌面更新链需要构建产物、签名和匹配平台的发布元数据。Tauri updater 的静态 JSON 可按系统与架构组织下载地址和签名内容。客户端使用预置公钥验证产物，发布私钥应只在受控发布环境中使用。',
    '本节只做离线元数据选择练习。生产接入还需安装并注册 updater 插件，配置 pubkey、HTTPS 端点和 createUpdaterArtifacts。CI 应先测试、构建、签名并检查下载地址，最后发布清单，避免用户拿到尚不可下载的版本。',
    '示例的标记字符串只能测试选择逻辑，不能证明产物可信。平台代码签名、Android 签名和桌面更新签名是不同环节。移动端更新依照相应分发渠道实施。',
    demo(`#[tauri::command]
fn select_asset(target: String) -> Result<String, String> {
    let manifest = serde_json::json!({
        "version": "0.2.0",
        "platforms": {
            "windows-x86_64": { "url": "https://example.org/lab.exe", "signature": "fixture" }
        }
    });
    let item = &manifest["platforms"][«"windows-x86_64"⇒target.as_str()»];
    item["url"].as_str().map(str::to_owned).ok_or("unsupported".into())
}`, `for (const target of ['windows-x86_64', 'linux-aarch64']) {
  try { print(await invoke('select_asset', { target })) }
  catch (error) { print(error) }
}`),
    '按传入的目标键选择产物，缺少平台时停止，不回退到其他架构。',
    'Windows x64 得到示例 URL，Linux ARM64 显示 unsupported。不会发起下载或安装。',
    '设计一个发布流水线，模拟资产尚未上传、更新取消、磁盘空间不足三种情况，明确怎样让用户继续使用已有版本。',
    '选择到正确的下载地址是否完成了更新验证？', ['还需由更新器验证实际产物签名', '看到网址就足够', '只需比较名称'], 0,
    '平台选择只解决匹配问题，完整更新流程仍要验证产物并妥善处理失败。'),
])

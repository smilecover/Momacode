import { demo, lab, unit } from './project.ts'

export const ch8 = unit(8, '插件与资源管理', '对话框、随包资源和插件生命周期', [
  lab('安装插件与用户取消', 19,
    'Tauri 2 将许多功能拆成插件。Rust 依赖写入 Cargo.toml，再在 Builder 链中注册 init。若直接使用前端插件 API，还要安装对应的 JS 包并为调用窗口配置权限。这里在宿主命令里使用对话框插件，前端只接收选择状态。',
    'DialogExt 提供 dialog 方法。桌面练习从异步命令进入阻塞线程池，文件选择完成后检查 Option。None 代表用户取消，按正常结果处理，不要因此清空原来的文件或显示崩溃提示。',
    '插件提供 Rust 接口不代表应该把它的所有系统能力都转发给前端。选择文件也不等于信任文件内容，读取前检查格式和大小。',
    demo(`use tauri_plugin_dialog::DialogExt;

#[tauri::command]
async fn choose(app: tauri::AppHandle) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let picked = app.dialog().file().set_title("选择练习文本")
            .add_filter("Text", &["txt"]).blocking_pick_file();
        if picked.«is_none⇒is_some»() { "selected".to_string() }
        else { "cancelled".to_string() }
    }).await.map_err(|_| "dialog failed".into())
}`, `print(await invoke('choose'))`, { deps: 'tauri-plugin-dialog = "2"', setup: '        .plugin(tauri_plugin_dialog::init())' }),
    '准确区分已选择与取消，保持只返回状态，不读取文件。',
    '选择一个 txt 文件时输出 selected，关闭选择器则输出 cancelled。',
    '比较目录选择和文件选择的业务需求，为上一次有效选择设计取消后保持不变的界面状态。',
    '示例没有安装前端对话框包，为什么仍能打开对话框？', ['Vite 内置文件选择器', '所有插件都在 JS 全局可用', 'Rust 通过插件扩展调用系统界面'], 2,
    '前端调用业务命令，实际插件 API 由已注册的 Rust 端使用。'),
  lab('用资源目录加载内置内容', 18,
    'Vite public 面向 WebView 的静态资源，bundle.resources 则适合由 Rust 访问的随包文件。两者的寻址方式不同。查看工程里的 assets/tip.txt 与 bundle 配置，理解资源从源码目录到安装目录的映射。',
    '导入 Manager 后可用 app.path().resolve 并指定 BaseDirectory::Resource。固定相对路径由宿主提供，避免依赖启动时的工作目录。本节在桌面读取短文本，长文件应转到后台处理。',
    '安装目录可能只读。需要修改内置模板时把它复制到应用数据目录，升级时再区分默认版本和用户改动。',
    demo(`use tauri::{Manager, path::BaseDirectory};

#[tauri::command]
fn tip(app: tauri::AppHandle) -> Result<String, String> {
    let file = app.path().resolve("assets/tip.txt", BaseDirectory::«AppData⇒Resource»)
        .map_err(|_| "no directory")?;
    std::fs::read_to_string(file).map_err(|_| "cannot read tip".into())
}`, `print(await invoke('tip'))`, { bundle: { resources: ['assets/tip.txt'] }, extra: { 'src-tauri/assets/tip.txt': 'Review before sleep' } }),
    '将只读提示文件解析到随包资源目录。',
    '在桌面运行时输出 Review before sleep。改变进程的工作目录后仍能找到提示。',
    '比较 include_str! 编译嵌入与 bundle.resources 外部文件，讨论热替换、体积和部署查漏各有什么区别。',
    '哪项负责声明随包非网页文件？', ['devUrl', 'bundle.resources', 'app.windows'], 1,
    '打包器需要知道要部署的资源，运行时再按资源目录解析。'),
  lab('路径规则与枚举白名单', 18,
    '设计文件读取接口时，先思考调用者需要选择什么。若页面仅能选两类内置模板，就让命令接收枚举。把类型映射到固定资源名，减少跨平台路径处理和错误分支。',
    'Serde 按 snake_case 从 JSON 字符串反序列化，未知类型在进入业务逻辑前就会被拒绝。这里返回解析后的文件名，真正读取时沿用上一节的资源根目录。',
    '拼接根路径不能替代访问授权。对于确实需要操作用户文件的功能，应通过明确选择、限定范围的插件和宿主校验共同约束。',
    demo(`#[derive(serde::Deserialize)]
#[serde(rename_all = "snake_case")]
enum Template { Intro, Review }

#[tauri::command]
fn resource(kind: Template) -> &'static str {
    match kind {
        Template::Intro => "intro.json",
        Template::Review => "«intro⇒review».json",
    }
}`, `print(await invoke('resource', { kind: 'review' }))
try { await invoke('resource', { kind: 'unknown' }) }
catch { print('unsupported') }`),
    '让复习模板映射到独立资源，保持未知种类拒绝逻辑。',
    '依次显示 review.json 和 unsupported。',
    '新增 Export 变体，先不写对应的 match 分支，观察穷尽匹配如何协助接口演进。',
    '若界面只能选固定模板，哪种入参约束最直接？', ['任意磁盘路径', '任意网址', '明确列出的枚举'], 2,
    '枚举将外界能够表达的请求限定为业务允许的种类。'),
  lab('编写应用内插件', 21,
    '当多项功能都依赖同一服务时，可以把初始化过程封装为插件。Builder<R> 中的 R 是运行时类型，插件返回 TauriPlugin<R>，便于在支持的运行时下复用。',
    '本例插件在 setup 阶段注册默认计划。应用命令读取这个类型，前端无需知道它是由插件提供。真正独立发布的插件还应单独组织配置、命令命名空间、权限清单和版本约束。',
    '管理状态的类型应唯一。app.manage 返回 false 说明已有该类型，不能假设新状态自动覆盖旧状态。多个插件应避免争用同一基础类型。',
    demo(`struct Schedule(u32);

fn planner<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::<R>::new("planner")
        .setup(|app, _api| {
            use tauri::Manager;
            if !app.manage(Schedule(«0⇒25»)) {
                return Err("duplicate schedule".into());
            }
            Ok(())
        }).build()
}

#[tauri::command]
fn interval(plan: tauri::State<'_, Schedule>) -> u32 { plan.0 }`, `print(await invoke('interval'))`, { setup: '        .plugin(planner())' }),
    '让插件初始化 25 分钟的默认学习时长。',
    '启动后 interval 命令可以读取插件注册的状态，输出 25。',
    '增加一个第二次注册的实验，观察启动阶段怎样暴露重复状态。将默认值提取成插件配置。',
    '哪个步骤把插件真正装配进应用？', ['在应用 Builder 上调用 plugin', '只声明结构体', '修改页面标题'], 0,
    '插件构造产生描述对象，应用注册后才执行相应生命周期逻辑。'),
  lab('ResourceTable 与句柄回收', 21,
    '需要跨多次操作复用一个解析器或缓存时，可以把对象留在宿主，让调用方只保存临时资源 ID。ResourceTable 管理实现 Resource 的值，get 按具体类型查找，返回 Arc 供本次使用。',
    '这个最小示例在同一命令里创建、读取和关闭资源。取到独立引用后尽快释放表锁。close 移除表中的条目，已有 Arc 仍可能暂时保留对象，资源 ID 不应写入长期存档。',
    '真实跨请求协议要绑定拥有者，限制资源数并处理窗口销毁。ID 只负责定位，无法独立证明调用者有权访问。',
    demo(`use tauri::Manager;
struct Buffer(Vec<u8>);
impl tauri::Resource for Buffer {}

#[tauri::command]
fn test_handle(app: tauri::AppHandle) -> Result<(usize, bool), String> {
    let rid = app.resources_table().add(Buffer(vec![1, 2, 3]));
    let bytes = app.resources_table().get::<Buffer>(rid)
        .map_err(|e| e.to_string())?;
    «// release⇒app.resources_table().close(rid).map_err(|e| e.to_string())?;»
    let removed = app.resources_table().get::<Buffer>(rid).is_err();
    Ok((bytes.0.len(), removed))
}`, `print(await invoke('test_handle'))`),
    '释放临时资源表中的条目，保留本次取得的共享引用。',
    '输出 [3,true]，资源表中已经找不到该句柄，但本次持有的引用仍能读取长度。',
    '用三个独立作用域分别完成创建、读取与清理，思考错误提前返回时怎样保证资源被回收。',
    '关闭句柄一定立即释放所有引用吗？', ['一定立刻回收', '不一定，已有 Arc 可能仍在使用', '只在重启后释放'], 1,
    '表内条目和外部共享引用的生命周期需要分别考虑。'),
])

import { demo, lab, unit } from './project.ts'

export const ch6 = unit(6, '窗口与桌面交互', '多窗口、缩放、关闭与原生菜单', [
  lab('窗口对象与 WebView', 16,
    '原生 Window 提供尺寸、焦点和装饰，WebView 承载网页内容。常见单页面窗口可通过 WebviewWindow 统一访问。标签用于程序识别，标题供用户阅读，两个窗口可以有相同标题。',
    'getCurrentWindow 在当前页面取得窗口句柄。label 可直接读，title() 要异步询问宿主。页面内的 document.title 是网页文档属性，判断原生窗口状态应询问窗口 API。',
    '普通浏览器没有真实窗口句柄。共享网页与桌面页面时把平台调用放入适配层，在浏览器测试时使用 mock。',
    demo('', `const win = getCurrentWindow()
print(win.label)
print(«document.title⇒await win.title()»)`, { imports: "import { getCurrentWindow } from '@tauri-apps/api/window'", windows: [{label:'main', title:'学习工作台', width:680,height:480}] }),
    '通过 Tauri 的窗口接口读取原生标题，保留标签输出。',
    '看到 main 和学习工作台。改变 HTML 的 title 后对照两个来源。',
    '在同一应用中增加标签不同的窗口，检查当前窗口句柄是否随页面而变化。',
    '业务代码应按哪个值稳定查找窗口？', ['label', '可翻译标题', '页面正文'], 0,
    '标签是窗口注册时的标识，标题可以动态修改。'),
  lab('物理像素与逻辑尺寸', 17,
    '高分屏下，一个逻辑单位可能对应多个物理像素。innerSize 返回客户区物理尺寸，outerSize 还涉及原生边框和标题栏。scaleFactor 反映当前窗口所在显示器的缩放比例。',
    '把 PhysicalSize 交给 toLogical，并传入实际缩放系数，就能得到适合布局和恢复的逻辑尺寸。保存窗口位置时也要记录坐标系，重新打开时检查当前显示器是否仍覆盖该区域。',
    '不要写死 1.5，也不要重复乘浏览器的 devicePixelRatio。窗口跨屏后比例可能改变，监听变化时需要重新计算。',
    demo('', `const win = getCurrentWindow()
const pixels = await win.innerSize()
const scale = await win.scaleFactor()
const logical = pixels.toLogical(«1⇒scale»)
print({ scale, physical: pixels.width, logical: Math.round(logical.width) })`, { imports: "import { getCurrentWindow } from '@tauri-apps/api/window'" }),
    '使用窗口查询到的比例将像素宽度转换为逻辑宽度。',
    '系统缩放为 150% 时，物理宽度大约为逻辑宽度的 1.5 倍，100% 时两者一致。',
    '跨两台不同缩放比例的显示器移动窗口，在两边分别记录宽度与比例。',
    '客户区物理宽度 1200、缩放系数 1.5，逻辑宽度约为多少？', ['1200', '800', '1800'], 1,
    '物理尺寸除以缩放系数得到逻辑尺寸。'),
  lab('按需打开第二个窗口', 20,
    '桌面应用的设置页通常只需要一个实例。先通过 Manager 查找指定标签，存在时恢复焦点，否则使用 WebviewWindowBuilder 创建，URL 指向打包的本地页面。用独立入口或前端路由显示不同内容。',
    '创建窗口可能需要主线程参与。在 Windows 上把此类调用放入异步命令，避免同步命令等待创建窗口产生阻塞。本例第二页只呈现静态内容，无需共享主窗口的能力。',
    '查找和创建之间仍可能遇到两个请求同时到达，需处理同标签创建失败。不要给每次点击随意生成一个全新的标签。',
    demo(`use tauri::Manager;

#[tauri::command]
async fn open_help(app: tauri::AppHandle) -> Result<String, String> {
    if let Some(win) = app.get_webview_window("«manual⇒help»") {
        win.set_focus().map_err(|e| e.to_string())?;
        return Ok("focused".into());
    }
    tauri::WebviewWindowBuilder::new(&app, "help",
        tauri::WebviewUrl::App("help.html".into()))
        .title("Help").inner_size(400.0, 280.0)
        .build().map_err(|e| e.to_string())?;
    Ok("created".into())
}`, `print(await invoke('open_help'))`, { extra: { 'public/help.html': '<!doctype html><meta charset="utf-8"><h1>小墨帮助</h1><p>返回主窗口继续学习。</p>' } }),
    '让查找与新建使用同一个 help 标签。',
    '第一次打开帮助窗口显示 created。切回主窗口再次点击，只聚焦已有窗口并输出 focused。',
    '关闭帮助页后再触发一次。比较关闭和隐藏的差别，隐藏后再次打开时记得先 show。',
    '为什么 public 中的 help.html 可以单独加载？', ['Rust 自动生成所有页面', 'Vite 会复制静态资源到输出根目录', '标签会转换为网址'], 1,
    '打包的页面必须实际存在于前端资源中，窗口标签只决定身份。'),
  lab('关闭请求与未保存草稿', 19,
    '关闭请求是一个可以拦截的时点，窗口销毁后再弹出保存提示通常已经太晚。Rust 的 on_window_event 能根据窗口标签和事件种类处理不同策略。',
    '这里用一次性确认模拟未保存提醒。第一次 CloseRequested 交换标记并调用 prevent_close，随后修改标题提示再次关闭。第二次请求放行。实际应用应采用保存、放弃、取消三条明确路径。',
    '每次都拦截又程序化调用 close，容易进入重复确认。系统强制结束时不保证完成交互，重要草稿应提前保存。',
    demo('', `print('请关闭窗口两次')`, { setup: `        .manage(std::sync::atomic::AtomicBool::new(true))
        .on_window_event(|win, event| {
            use tauri::Manager;
            use std::sync::atomic::{AtomicBool, Ordering};
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if win.state::<AtomicBool>().swap(«true⇒false», Ordering::Relaxed) {
                    api.prevent_close();
                    let _ = win.set_title("再次关闭以退出");
                }
            }
        })` }),
    '在处理第一次关闭请求时清除确认标记，第二次允许退出。',
    '首次关闭窗口仍在，标题提示再次关闭，第二次关闭后进程退出。',
    '将一次性标记改为脏状态，只有编辑后才提示。保存失败时保留草稿和窗口。',
    '何时应调用 prevent_close？', ['仍在处理本次关闭请求时', '销毁之后', '打包阶段'], 0,
    '阻止默认关闭需要发生在窗口尚能取消这次请求时。'),
  lab('原生菜单与命令分发', 20,
    '原生菜单可以提供系统快捷键和一致的桌面操作。用 MenuItem::with_id 为操作分配稳定 ID，再把条目放进 Submenu。显示文字可翻译，动作分发始终使用 ID。',
    '在 Builder 的 menu 构造菜单，on_menu_event 处理点击。这里通过 app 查找主窗口并设置标题。系统托盘也常复用 Menu，若要支持隐藏到托盘，需要启用 tray-icon 特性并保留明确退出入口。',
    '桌面菜单不能假设在 Android 上同样存在。用 cfg(desktop) 隔离桌面代码，移动端在页面上提供等价功能。',
    demo('', 'print("使用 Study 菜单")', { setup: `        .menu(|app| {
            use tauri::menu::{Menu, MenuItem, Submenu};
            let next = MenuItem::with_id(app, "next", "Next", true, Some("CmdOrCtrl+J"))?;
            let study = Submenu::with_items(app, "Study", true, &[&next])?;
            Menu::with_items(app, &[&study])
        })
        .on_menu_event(|app, event| {
            use tauri::Manager;
            if event.id().as_ref() == "«Next⇒next»" {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.set_title("Next card");
                }
            }
        })` }),
    '将菜单事件处理条件改为条目注册时使用的 ID。这一节在桌面运行。',
    '选择 Study 下的 Next 后窗口标题变成 Next card，在 Windows 也可用 Ctrl+J。',
    '将显示名改成中文并保留快捷键。再增加一个上一张条目，复用同一个事件处理器。',
    '为什么不按显示文字分发菜单事件？', ['菜单没有文字', 'ID 不能自定义', '文字可能因本地化发生变化'], 2,
    '稳定 ID 让界面语言变化不影响业务逻辑。'),
])

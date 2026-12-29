#[cfg(desktop)]
mod exercise;
mod updates;

#[cfg(windows)]
fn style_window(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    use tauri::Manager;
    use windows_sys::Win32::Graphics::Dwm::{
        DWMWA_BORDER_COLOR, DWMWA_COLOR_NONE, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND,
        DwmSetWindowAttribute,
    };

    if let Some(window) = app.get_webview_window("main") {
        let hwnd = window.hwnd()?.0;
        // Keep DWM's resize area and shadow. Older Windows versions ignore these attributes.
        for (attribute, value) in [
            (DWMWA_BORDER_COLOR, DWMWA_COLOR_NONE),
            (DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND as u32),
        ] {
            // SAFETY: the live main window owns hwnd and both attributes take a 32-bit value.
            unsafe {
                DwmSetWindowAttribute(
                    hwnd,
                    attribute as u32,
                    std::ptr::from_ref(&value).cast(),
                    std::mem::size_of_val(&value) as u32,
                );
            }
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(
        tauri_plugin_opener::Builder::new()
            .open_js_links_on_click(false)
            .build(),
    );
    #[cfg(windows)]
    let builder = builder.setup(style_window);
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            updates::install_update,
            updates::release_asset,
            updates::open_release,
            exercise::rust_exercise,
            exercise::c_exercise
        ]);
    #[cfg(mobile)]
    let builder = builder.invoke_handler(tauri::generate_handler![
        updates::release_asset,
        updates::open_release,
    ]);
    builder
        .run(tauri::generate_context!())
        .expect("failed to run Momacode");
}

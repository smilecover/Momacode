#[cfg(desktop)]
mod rust_exercise;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = builder.invoke_handler(tauri::generate_handler![rust_exercise::rust_exercise]);
    builder
        .run(tauri::generate_context!())
        .expect("failed to run Momacode");
}

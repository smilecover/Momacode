use serde_json::json;
use tauri::{
    Manager, State, Wry,
    ipc::Channel,
    plugin::{Builder, PluginHandle, TauriPlugin},
};

pub fn plugin() -> TauriPlugin<Wry> {
    Builder::new("apk-update")
        .setup(|app, api| {
            let plugin = api.register_android_plugin("com.smilecover.momacode", "ApkUpdater")?;
            app.manage(Updater(plugin));
            Ok(())
        })
        .build()
}

pub struct Updater(PluginHandle<Wry>);

#[tauri::command]
pub async fn install_apk(
    updater: State<'_, Updater>,
    version: String,
    asset: String,
    size: u64,
    digest: String,
    progress: Channel,
) -> Result<String, String> {
    if asset != super::updates::release_asset() && asset != "Android-universal.apk" {
        return Err("安装包与设备架构不匹配。".into());
    }
    let request = json!({
        "version": version, "asset": asset, "size": size, "digest": digest, "progress": progress,
    });
    updater
        .0
        .run_mobile_plugin_async("install", request)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn cancel_apk(updater: State<'_, Updater>) -> Result<(), String> {
    updater
        .0
        .run_mobile_plugin_async("cancel", json!({}))
        .await
        .map_err(|e| e.to_string())
}

use tauri_plugin_opener::OpenerExt;

const RELEASES: &str = "https://github.com/smilecover/Momacode/releases";

// The binary knows its actual architecture, even in an Android universal APK.
#[tauri::command]
pub fn release_asset() -> &'static str {
    use std::env::consts::{ARCH, OS};
    use tauri::utils::{config::BundleType, platform::bundle_type};
    match (OS, ARCH, bundle_type()) {
        ("android", "aarch64", _) => "Android-arm64-v8a.apk",
        ("android", "arm", _) => "Android-armeabi-v7a.apk",
        ("android", "x86", _) => "Android-x86.apk",
        ("android", "x86_64", _) => "Android-x86_64.apk",
        ("android", _, _) => "Android-universal.apk",
        ("windows", "x86_64", Some(BundleType::Msi)) => "Windows-x64.msi",
        ("windows", "x86", Some(BundleType::Msi)) => "Windows-x86.msi",
        ("windows", "x86_64", _) => "Windows-x64-Setup.exe",
        ("windows", "aarch64", _) => "Windows-arm64-Setup.exe",
        ("windows", "x86", _) => "Windows-x86-Setup.exe",
        ("macos", _, _) => "macOS-universal.dmg",
        ("linux", "x86_64", Some(BundleType::Deb)) => "Linux-x64.deb",
        ("linux", "aarch64", Some(BundleType::Deb)) => "Linux-arm64.deb",
        ("linux", "x86_64", Some(BundleType::Rpm)) => "Linux-x64.rpm",
        ("linux", "aarch64", Some(BundleType::Rpm)) => "Linux-arm64.rpm",
        ("linux", "x86_64", _) => "Linux-x64.AppImage",
        ("linux", "aarch64", _) => "Linux-arm64.AppImage",
        _ => "",
    }
}

// Never hand URLs from an API response or the webview to the OS.
#[tauri::command]
pub fn open_release(
    app: tauri::AppHandle,
    version: Option<String>,
    asset: Option<String>,
) -> Result<(), String> {
    let url = match (version, asset) {
        (Some(v), Some(file)) => {
            let numbers: Vec<_> = v.split('.').collect();
            if numbers.len() != 3
                || numbers
                    .iter()
                    .any(|s| s.is_empty() || s.len() > 9 || !s.bytes().all(|b| b.is_ascii_digit()))
            {
                return Err("版本号无效".into());
            }
            if file.is_empty()
                || !(file == release_asset()
                    || cfg!(target_os = "android") && file == "Android-universal.apk")
            {
                return Err("安装包与平台不匹配".into());
            }
            format!("{RELEASES}/download/v{v}/Momacode-{v}-{file}")
        }
        _ => format!("{RELEASES}/latest"),
    };
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|err| err.to_string())
}

#[cfg(desktop)]
#[tauri::command]
pub async fn install_update(
    app: tauri::AppHandle,
    version: String,
    progress: tauri::ipc::Channel<(u64, Option<u64>, bool)>,
) -> Result<(), String> {
    use std::sync::Mutex;
    use std::time::{Duration, Instant};
    use tauri_plugin_updater::UpdaterExt;

    static BUSY: Mutex<bool> = Mutex::new(false);
    struct DownloadGuard;
    impl Drop for DownloadGuard {
        fn drop(&mut self) {
            *BUSY.lock().unwrap() = false;
        }
    }
    {
        let mut busy = BUSY.lock().unwrap();
        if *busy {
            return Err("已有更新任务正在运行".into());
        }
        *busy = true;
    }
    let _guard = DownloadGuard;
    let asset = match release_asset() {
        "macOS-universal.dmg" => "macOS-universal.app.tar.gz",
        file if file.ends_with(".exe") || file.ends_with(".msi") || file.ends_with(".AppImage") => {
            file
        }
        _ => return Err("请通过系统包管理器安装此版本".into()),
    };
    let updater = app
        .updater_builder()
        .configure_client(|client| {
            client
                .connect_timeout(Duration::from_secs(15))
                .read_timeout(Duration::from_secs(35))
        })
        .build()
        .map_err(|_| "更新配置不可用")?;
    let update = updater
        .check()
        .await
        .map_err(|_| "无法读取已签名的更新清单")?
        .ok_or("发布版本已变化，请重新检查")?;
    // The selected release and native installer must match what the user confirmed.
    let expected = format!("{RELEASES}/download/v{version}/Momacode-{version}-{asset}");
    if update.version != version || update.download_url.as_str() != expected {
        return Err("更新版本或安装包与本机不匹配，请重新检查".into());
    }
    let mut received = 0u64;
    let mut last = Instant::now();
    update
        .download_and_install(
            |chunk, total| {
                received += chunk as u64;
                if last.elapsed() >= Duration::from_millis(150) {
                    let _ = progress.send((received, total, false));
                    last = Instant::now();
                }
            },
            || {
                let _ = progress.send((0, None, true));
            },
        )
        .await
        .map_err(|_| "下载、签名验证或安装失败，请重试或查看 GitHub 发布页")?;
    #[cfg(not(windows))]
    app.restart();
    #[cfg(windows)]
    Ok(())
}

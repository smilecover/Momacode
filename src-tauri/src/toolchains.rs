//! Desktop tool updates. The webview can select a tool, never an executable,
//! working directory, channel, package name or command line.
use std::{
    env, fs,
    io::{Read, Seek, SeekFrom},
    path::{Path, PathBuf},
    process::{Command, Stdio},
    sync::Mutex,
    thread,
    time::{Duration, Instant},
};

#[derive(Clone, Copy, serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Tool {
    Rust,
    Tauri,
    #[serde(rename = "tauri-cargo")]
    TauriCargo,
    Flutter,
    Typescript,
}

#[derive(serde::Serialize, serde::Deserialize, PartialEq, Debug)]
pub struct Installation {
    version: String,
    channel: String,
    path: String,
    extra: String,
}

static BUSY: Mutex<()> = Mutex::new(());
pub static RUST: Mutex<()> = Mutex::new(());

fn locate(name: &str) -> Result<PathBuf, String> {
    env::split_paths(&env::var_os("PATH").unwrap_or_default())
        .filter(|dir| dir.is_absolute())
        .map(|dir| dir.join(name))
        .find(|path| path.is_file())
        .ok_or_else(|| {
            format!("未在 PATH 中找到 {name}。请检查安装方式和环境变量，修改后重启 Momacode。")
        })
}

// Inspect the nearest project setting without running a proxy in the project.
// A proxy may otherwise start downloading the toolchain named by the project.
fn project_channel(start: &Path) -> Option<String> {
    for dir in start.ancestors() {
        for name in ["rust-toolchain", "rust-toolchain.toml"] {
            let path = dir.join(name);
            let Ok(metadata) = path.symlink_metadata() else {
                continue;
            };
            if !metadata.is_file() || metadata.len() > 16 * 1024 {
                return None;
            }
            let text = fs::read_to_string(path).ok()?;
            let value = text.trim();
            let channel = if name == "rust-toolchain" && !value.contains(['\n', '[']) {
                value.to_owned()
            } else {
                value
                    .parse::<toml::Table>()
                    .ok()?
                    .get("toolchain")?
                    .get("channel")?
                    .as_str()?
                    .to_owned()
            };
            return (!channel.is_empty()
                && channel.len() <= 100
                && channel
                    .bytes()
                    .all(|c| c.is_ascii_alphanumeric() || b".-_".contains(&c)))
            .then_some(channel);
        }
    }
    None
}

fn run(cmd: &mut Command, cwd: &Path, timeout: u64) -> Result<String, String> {
    execute(cmd, cwd, timeout, None)
}

fn execute(
    cmd: &mut Command,
    cwd: &Path,
    timeout: u64,
    limit: Option<u64>,
) -> Result<String, String> {
    // No shell input or user arguments. Temporary files drain verbose downloads
    // without filling two pipes or holding the entire log in memory.
    let error = |e: std::io::Error| e.to_string();
    let mut out = tempfile::tempfile().map_err(error)?;
    let mut err = tempfile::tempfile().map_err(error)?;
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    let mut child = cmd
        .current_dir(cwd)
        .stdin(Stdio::null())
        .stdout(out.try_clone().map_err(error)?)
        .stderr(err.try_clone().map_err(error)?)
        .env("RUSTUP_AUTO_INSTALL", "0")
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("FLUTTER_SUPPRESS_ANALYTICS", "true")
        .env_remove("NODE_OPTIONS")
        .env_remove("NODE_PATH")
        .spawn()
        .map_err(|e| format!("无法启动工具。{e}"))?;
    let start = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(s)) => break s,
            Ok(None) if start.elapsed().as_secs() < timeout => {
                thread::sleep(Duration::from_millis(100))
            }
            result => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(result
                    .err()
                    .map(|e| e.to_string())
                    .unwrap_or_else(|| "工具响应超时，请在终端检查进程和安装状态。".into()));
            }
        }
    };
    let tail = |f: &mut fs::File, size: u64| -> Result<String, String> {
        let offset = f.metadata().map_err(error)?.len().saturating_sub(size);
        f.seek(SeekFrom::Start(offset)).map_err(error)?;
        let mut bytes = Vec::new();
        f.take(size).read_to_end(&mut bytes).map_err(error)?;
        Ok(String::from_utf8_lossy(&bytes).trim().to_owned())
    };
    if status.success() {
        if out.metadata().map_err(error)?.len() > limit.unwrap_or(u64::MAX) {
            return Err("工具返回的版本信息过长，无法安全判断安装状态。".into());
        }
        return tail(&mut out, limit.unwrap_or(2048));
    }
    let msg = tail(&mut err, 2048)?;
    Err(format!(
        "工具执行失败（{status}）\n{}",
        if msg.is_empty() {
            tail(&mut out, 2048)?
        } else {
            msg
        }
    ))
}

fn read_package(file: &Path) -> Result<serde_json::Value, String> {
    let data = fs::read(file).map_err(|e| e.to_string())?;
    serde_json::from_slice(&data).map_err(|e| e.to_string())
}

fn semver(s: &str) -> Result<[u32; 3], String> {
    let mut parts = s.split('.');
    let mut nums = [0; 3];
    let error = "仅支持三段式正式版本，预览版请用原管理工具维护。";
    for num in &mut nums {
        let part = parts.next().ok_or(error)?;
        *num = part.parse().map_err(|_| error)?;
        if part != num.to_string() {
            return Err(error.into());
        }
    }
    if parts.next().is_some() {
        return Err(error.into());
    }
    Ok(nums)
}

fn tauri_version(version: &str) -> Result<[u32; 3], String> {
    let parsed = semver(version)?;
    if parsed[0] != 2 {
        return Err("仅支持 Tauri CLI 2.x。跨主版本迁移请按照项目的版本要求手动处理。".into());
    }
    Ok(parsed)
}

fn cargo_tauri_version(list: &str) -> Result<String, String> {
    let Some(line) = list.lines().find(|s| s.starts_with("tauri-cli ")) else {
        if list
            .lines()
            .any(|s| matches!(s.trim(), "cargo-tauri" | "cargo-tauri.exe"))
        {
            return Err("cargo-tauri 来自其他安装包，请使用原安装方式维护。".into());
        }
        return Ok(String::new());
    };
    // Git, local path and alternate registry installations include a source
    // suffix. Do not replace these builds with a crates.io package.
    let v = line
        .strip_prefix("tauri-cli v")
        .and_then(|v| v.strip_suffix(':'))
        .filter(|v| !v.contains(' '))
        .ok_or("仅支持从 crates.io 安装的 tauri-cli，其他来源请使用原安装方式维护。")?;
    tauri_version(v)?;
    Ok(v.to_owned())
}

fn npm_target(output: &str, tauri: bool) -> Result<String, String> {
    let parsed: serde_json::Value =
        serde_json::from_str(output).map_err(|_| "无法读取 npm 版本。")?;
    if !tauri {
        let v = parsed.as_str().ok_or("无法读取 npm 正式版。")?;
        semver(v)?;
        return Ok(v.to_owned());
    }
    // npm view on a major range can return a scalar or an unsorted array.
    let versions = parsed
        .as_array()
        .map(Vec::as_slice)
        .unwrap_or(std::slice::from_ref(&parsed));
    versions
        .iter()
        .filter_map(|v| v.as_str())
        .filter_map(|v| tauri_version(v).ok().map(|number| (number, v)))
        .max()
        .map(|(_, v)| v.to_owned())
        .ok_or_else(|| "npm 没有返回可用的 Tauri CLI 2.x 正式版。".into())
}

impl Tool {
    fn program(self) -> Result<PathBuf, String> {
        match self {
            Self::Rust | Self::TauriCargo => {
                let binary = if matches!(self, Self::Rust) {
                    "rustup"
                } else {
                    "cargo"
                };
                let name = format!("{binary}{}", env::consts::EXE_SUFFIX);
                locate(&name).or_else(|error| {
                    // GUI launchers on macOS/Linux may omit ~/.cargo/bin from PATH.
                    env::var_os("CARGO_HOME")
                        .map(PathBuf::from)
                        .or_else(|| env::home_dir().map(|home| home.join(".cargo")))
                        .map(|home| home.join("bin").join(name))
                        .filter(|exe| exe.is_absolute() && exe.is_file())
                        .ok_or(error)
                })
            }
            Self::Flutter => locate(if cfg!(windows) {
                "flutter.bat"
            } else {
                "flutter"
            }),
            Self::Typescript | Self::Tauri => {
                locate(if cfg!(windows) { "node.exe" } else { "node" })
            }
        }
    }

    fn npm(node: &Path) -> Result<Command, String> {
        #[cfg(windows)]
        let cli = node
            .with_file_name("node_modules")
            .join("npm/bin/npm-cli.js");
        #[cfg(not(windows))]
        let cli = locate("npm")?.canonicalize().map_err(|e| e.to_string())?;
        if !cli.is_file() || !cli.ends_with("npm-cli.js") {
            return Err("找不到 Node 配套的 npm CLI，请用原管理工具更新。".into());
        }
        let mut cmd = Command::new(node);
        cmd.arg(cli);
        Ok(cmd)
    }

    fn inspect(self, path: &Path, cwd: &Path) -> Result<Installation, String> {
        let mut item = Installation {
            version: String::new(),
            channel: String::new(),
            path: path.display().to_string(),
            extra: String::new(),
        };
        match self {
            Self::Rust => {
                let version = run(
                    Command::new(path).args(["run", "stable", "rustc", "--version"]),
                    cwd,
                    25,
                )
                .map_err(|e| {
                    format!(
                        "无法读取 rustup 的 stable 工具链。请确认已通过 rustup 安装 stable。\n{e}"
                    )
                })?;
                let v = version
                    .strip_prefix("rustc ")
                    .and_then(|s| s.split_whitespace().next())
                    .ok_or("无法识别 rustc 版本。")?;
                semver(v)?;
                item.version = v.into();
                item.channel = "stable".into();
                let active = run(
                    Command::new(path).args(["show", "active-toolchain"]),
                    cwd,
                    15,
                )
                .unwrap_or_else(|_| "无法识别".into());
                item.extra = format!("练习目录的 rustup 选择为 {active}");
                if let Some(channel) = env::current_dir()
                    .ok()
                    .and_then(|cwd| project_channel(&cwd))
                {
                    item.extra.push_str(&format!(
                        "。启动目录的项目配置指定 {channel}，本次保留配置。"
                    ));
                }
            }
            Self::Flutter => {
                let bin = path.parent().ok_or("缺少 Flutter bin 目录")?;
                let root = bin.parent().ok_or("缺少 Flutter SDK 目录")?;
                if cfg!(windows) && item.path.contains(['%', '!', '&', '|', '<', '>', '^', '"']) {
                    return Err("此 Flutter 路径含特殊字符，请在终端更新。".into());
                }
                let head = fs::read_to_string(root.join(".git/HEAD")).unwrap_or_default();
                let channel = head.trim().strip_prefix("ref: refs/heads/").unwrap_or("");
                if !matches!(channel, "stable" | "beta")
                    || !root.join("packages/flutter_tools").is_dir()
                    || root
                        .canonicalize()
                        .map_err(|e| e.to_string())?
                        .components()
                        .any(|p| {
                            matches!(
                                p.as_os_str().to_string_lossy().to_lowercase().as_str(),
                                ".fvm" | "fvm"
                            )
                        })
                {
                    return Err("仅支持直接安装的 stable / beta 渠道 Flutter SDK。固定版本或由 FVM 管理的 SDK 请用原工具维护。".into());
                }
                let meta = read_package(&bin.join("cache/flutter.version.json"))
                    .map_err(|_| "请先在终端运行 flutter --version 初始化 SDK 缓存。")?;
                if meta["channel"].as_str() != Some(channel) {
                    return Err("渠道与缓存不一致，请先运行 flutter --version。".into());
                }
                item.version = meta["frameworkVersion"]
                    .as_str()
                    .ok_or("无法识别 Flutter 版本")?
                    .into();
                item.channel = channel.into();
                item.extra = format!(
                    "随附 Dart {}",
                    meta["dartSdkVersion"].as_str().unwrap_or("版本未知")
                );
            }
            Self::TauriCargo => {
                let list = execute(
                    Command::new(path).args(["install", "--list", "--offline"]),
                    cwd,
                    30,
                    Some(1024 * 1024),
                )?;
                item.version = cargo_tauri_version(&list)?;
                item.channel = "Cargo · 2.x".into();
                item.extra = "tauri-cli · cargo tauri".into();
            }
            Self::Typescript | Self::Tauri => {
                let tauri = matches!(self, Self::Tauri);
                let name = if tauri {
                    "@tauri-apps/cli"
                } else {
                    "typescript"
                };
                let root =
                    PathBuf::from(run(Self::npm(path)?.args(["root", "--global"]), cwd, 20)?);
                let package = root.join(name);
                if !root.is_absolute()
                    || package.is_symlink()
                    || tauri && root.join("@tauri-apps").is_symlink()
                {
                    return Err(
                        "无法确认 npm 全局目录或检测到链接包，请使用原管理工具维护。".into(),
                    );
                }
                item.channel = if tauri { "npm · 2.x" } else { "npm · latest" }.into();
                item.extra = package.display().to_string();
                if !package.try_exists().map_err(|e| e.to_string())? {
                    if tauri {
                        return Ok(item);
                    }
                    return Err(
                        "未检测到 npm 全局安装的 TypeScript。项目依赖由项目自行管理。".into(),
                    );
                }
                let meta = read_package(&package.join("package.json"))?;
                if meta["name"] != name {
                    return Err(format!("无法确认 {name} 的安装来源。"));
                }
                item.version = meta["version"].as_str().ok_or("无法识别全局包版本")?.into();
                if tauri {
                    tauri_version(&item.version)?;
                } else {
                    semver(&item.version)?;
                }
            }
        }
        Ok(item)
    }

    fn upgrade(self, path: &Path, cwd: &Path, current: &Installation) -> Result<(), String> {
        match self {
            Self::Rust => {
                run(
                    Command::new(path).args(["update", "stable", "--no-self-update"]),
                    cwd,
                    1200,
                )?;
            }
            Self::Flutter => {
                run(Command::new(path).arg("upgrade"), cwd, 1800)?;
            }
            Self::TauriCargo => {
                run(
                    Command::new(path).args([
                        "install",
                        "tauri-cli",
                        "--version",
                        "^2.0.0",
                        "--locked",
                    ]),
                    cwd,
                    3600,
                )?;
            }
            Self::Typescript | Self::Tauri => {
                let tauri = matches!(self, Self::Tauri);
                let (name, range) = if tauri {
                    ("@tauri-apps/cli", "@tauri-apps/cli@2")
                } else {
                    ("typescript", "typescript@latest")
                };
                let target = execute(
                    Self::npm(path)?.args(["view", range, "version", "--json"]),
                    cwd,
                    120,
                    Some(65536),
                )?;
                let version = npm_target(&target, tauri)?;
                if current.version.is_empty() || semver(&version)? > semver(&current.version)? {
                    run(
                        Self::npm(path)?
                            .args([
                                "install",
                                "--global",
                                "--ignore-scripts",
                                "--no-audit",
                                "--no-fund",
                            ])
                            .arg(format!("{name}@{version}")),
                        cwd,
                        600,
                    )?;
                }
            }
        }
        Ok(())
    }
}

#[tauri::command]
pub async fn manage_toolchain(
    window: tauri::WebviewWindow,
    tool: Tool,
    confirmed: Option<Installation>,
) -> Result<Installation, String> {
    if window.label() != "main" {
        return Err("仅主窗口可以管理工具链。".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let _busy = BUSY.try_lock().map_err(|_| "已有工具任务正在运行。")?;
        let _rust = if confirmed.is_some() && matches!(tool, Tool::Rust | Tool::TauriCargo) {
            Some(RUST.try_lock().map_err(|_| "请等待本机 Rust 练习结束。")?)
        } else {
            None
        };
        let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
        let exe = tool.program()?;
        manage(tool, &exe, dir.path(), confirmed)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn manage(
    tool: Tool,
    exe: &Path,
    cwd: &Path,
    confirmed: Option<Installation>,
) -> Result<Installation, String> {
    let current = tool.inspect(exe, cwd)?;
    let Some(expected) = confirmed else {
        return Ok(current);
    };
    if current != expected {
        return Err("检测到工具版本或路径变化，请重新检测后再更新。".into());
    }
    tool.upgrade(exe, cwd, &current)?;
    let after = tool
        .inspect(exe, cwd)
        .map_err(|e| format!("命令已结束，复查版本失败。{e}"))?;
    if after.version.is_empty() {
        return Err("命令已结束，但未检测到 Tauri CLI，建议检查包管理器配置。".into());
    }
    Ok(after)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lockfiles_are_read_only_and_nearest_wins() {
        let dir = tempfile::tempdir().unwrap();
        let child = dir.path().join("project");
        fs::create_dir(&child).unwrap();
        fs::write(dir.path().join("rust-toolchain"), "stable").unwrap();
        let file = child.join("rust-toolchain.toml");
        let pin = "[toolchain]\nchannel = \"1.78.0\" # MSRV";
        fs::write(&file, pin).unwrap();
        assert_eq!(project_channel(&child).as_deref(), Some("1.78.0"));
        assert_eq!(fs::read_to_string(&file).unwrap(), pin);
        fs::write(child.join("rust-toolchain"), "nightly-2026-01-12").unwrap();
        assert_eq!(
            project_channel(&child).as_deref(),
            Some("nightly-2026-01-12")
        );
    }

    #[test]
    fn flutter_requires_a_matching_supported_branch() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        for sub in ["bin/cache", ".git", "packages/flutter_tools"] {
            fs::create_dir_all(root.join(sub)).unwrap();
        }
        fs::write(
            root.join("bin/cache/flutter.version.json"),
            r#"{"channel":"stable","frameworkVersion":"3.40.0","dartSdkVersion":"3.10.0"}"#,
        )
        .unwrap();
        let check = || Tool::Flutter.inspect(&root.join("bin/flutter"), root);
        for head in [
            "123456abcdef",
            "ref: refs/heads/beta",
            "ref: refs/heads/master",
        ] {
            fs::write(root.join(".git/HEAD"), head).unwrap();
            assert!(check().is_err());
        }
        fs::write(root.join(".git/HEAD"), "ref: refs/heads/stable").unwrap();
        assert_eq!(check().unwrap().version, "3.40.0");
        assert!(check().unwrap().extra.contains("3.10.0"));
    }

    #[test]
    #[cfg(windows)]
    fn only_upgrades_existing_global_typescript_to_a_newer_release() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        let node = root.join("fake-node.bat");
        let npm = root.join("node_modules/npm/bin");
        let global = root.join("global/typescript");
        fs::create_dir_all(&npm).unwrap();
        fs::create_dir_all(&global).unwrap();
        fs::write(npm.join("npm-cli.js"), "").unwrap();
        fs::write(&node,r#"@echo off
if "%2 %3"=="root --global" (echo %CD%\global& exit /b 0)
if "%2 %3 %4 %5"=="view typescript@latest version --json" (echo "6.0.0"& exit /b 0)
if "%2 %3 %4 %5 %6 %7"=="install --global --ignore-scripts --no-audit --no-fund typescript@6.0.0" (echo {"name":"typescript","version":"6.0.0"}>global\typescript\package.json& exit /b 0)
exit /b 1
"#).unwrap();
        let check = |expected| manage(Tool::Typescript, &node, root, expected);
        assert!(check(None).is_err());
        let set_version = |v: &str| {
            fs::write(
                global.join("package.json"),
                serde_json::json!({"name":"typescript","version":v}).to_string(),
            )
            .unwrap()
        };
        set_version("6.1.0-beta");
        assert!(check(None).is_err());
        set_version("6.1.0");
        assert_eq!(check(Some(check(None).unwrap())).unwrap().version, "6.1.0");
        set_version("5.9.0");
        assert_eq!(check(Some(check(None).unwrap())).unwrap().version, "6.0.0");
    }

    #[test]
    fn tauri_channels_only_accept_stable_v2() {
        assert_eq!(
            npm_target(r#"["2.13.1","2.9.0","2.14.0-rc.1","3.0.0"]"#, true).unwrap(),
            "2.13.1"
        );
        assert_eq!(npm_target(r#""2.6.0""#, true).unwrap(), "2.6.0");
        assert!(npm_target(r#"["1.2.3","3.0.0","2.5.0 --force"]"#, true).is_err());
        assert_eq!(
            cargo_tauri_version("unrelated v1.0.0:\n    example").unwrap(),
            ""
        );
        assert_eq!(
            cargo_tauri_version("tauri-cli v2.13.1:\n    cargo-tauri.exe").unwrap(),
            "2.13.1"
        );
        for invalid in [
            "tauri-cli v1.5.0:",
            "tauri-cli v2.2.0-rc.3:",
            "tauri-cli v2.3.4 (C:\\src\\tauri):",
            "tauri-cli v2.3.4 (https://github.com/tauri-apps/tauri#abcd):",
            "another-package v1.0.0:\n    cargo-tauri",
        ] {
            assert!(cargo_tauri_version(invalid).is_err(), "{invalid}");
        }
    }

    #[cfg(windows)]
    #[test]
    fn tauri_installs_only_after_confirmation_and_rechecks_each_manager() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        let node = root.join("test-node.bat");
        let npm = root.join("node_modules/npm/bin");
        fs::create_dir_all(&npm).unwrap();
        fs::write(npm.join("npm-cli.js"), "").unwrap();
        fs::write(&node,r#"@echo off
if "%2 %3"=="root --global" (echo %CD%\global& exit /b 0)
if "%2 %3 %4 %5"=="view @tauri-apps/cli@2 version --json" (echo ["2.9.1","2.13.0"]& exit /b 0)
if "%2 %3 %4 %5 %6 %7"=="install --global --ignore-scripts --no-audit --no-fund @tauri-apps/cli@2.13.0" (
  mkdir global\@tauri-apps\cli
  echo {"name":"@tauri-apps/cli","version":"2.13.0"}>global\@tauri-apps\cli\package.json
  exit /b 0
)
exit /b 1
"#).unwrap();
        let cargo = root.join("test-cargo.bat");
        fs::write(
            &cargo,
            r#"@echo off
if "%1 %2 %3"=="install --list --offline" (
  if exist installed.txt type installed.txt
  exit /b 0
)
if "%1 %2 %3 %~4 %5"=="install tauri-cli --version ^2.0.0 --locked" (
  echo tauri-cli v2.12.0:>installed.txt
  exit /b 0
)
exit /b 1
"#,
        )
        .unwrap();
        let npm_check = |confirmed| manage(Tool::Tauri, &node, root, confirmed);
        let cargo_check = |confirmed| manage(Tool::TauriCargo, &cargo, root, confirmed);
        let empty = npm_check(None).unwrap();
        assert!(empty.version.is_empty());
        assert!(cargo_check(Some(empty)).is_err());
        assert!(!root.join("installed.txt").exists());
        assert_eq!(
            npm_check(Some(npm_check(None).unwrap())).unwrap().version,
            "2.13.0"
        );
        let file = root.join("global/@tauri-apps/cli/package.json");
        fs::write(&file, r#"{"name":"@tauri-apps/cli","version":"2.14.0"}"#).unwrap();
        assert_eq!(
            npm_check(Some(npm_check(None).unwrap())).unwrap().version,
            "2.14.0"
        );
        fs::write(&file, r#"{"name":"@tauri-apps/cli","version":"1.6.0"}"#).unwrap();
        assert!(npm_check(None).is_err());
        let empty = cargo_check(None).unwrap();
        assert!(empty.version.is_empty());
        assert_eq!(cargo_check(Some(empty)).unwrap().version, "2.12.0");
    }

    #[test]
    fn accepts_only_release_numbers_and_fixed_tools() {
        assert!(semver("1.100.0").unwrap() > semver("1.99.1").unwrap());
        for s in ["1.2", "1.0.0-beta", "2.3.4.5", "1.0.1 --force"] {
            assert!(semver(s).is_err());
        }
        assert!(serde_json::from_str::<Tool>(r#""rustup update""#).is_err());
    }

    #[test]
    fn inspect_confirm_and_recheck_with_fake_rustup() {
        let dir = tempfile::tempdir().unwrap();
        let cwd = dir.path();
        let (file, script) = if cfg!(windows) {
            (
                "test.bat",
                r#"@echo off
if "%*"=="show active-toolchain" (echo stable-test& exit /b 0)
if "%*"=="run stable rustc --version" (type version& exit /b 0)
if "%*"=="update stable --no-self-update" (echo rustc 1.101.0>version& exit /b 0)
exit /b 1
"#,
            )
        } else {
            (
                "test",
                r#"#!/bin/sh
case "$*" in
"show active-toolchain") echo stable-test;;
"run stable rustc --version") cat version;;
"update stable --no-self-update") echo rustc 1.101.0 >version;;
*) exit 1;;
esac
"#,
            )
        };
        let exe = cwd.join(file);
        fs::write(&exe, script).unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(&exe, fs::Permissions::from_mode(0o700)).unwrap();
        }
        let simulate = |confirmed| manage(Tool::Rust, &exe, cwd, confirmed);
        let version = cwd.join("version");
        fs::write(&version, "rustc 1.99.0").unwrap();
        let first = simulate(None).unwrap();
        assert_eq!(first.version, "1.99.0");
        fs::write(&version, "rustc 1.100.0").unwrap();
        assert!(simulate(Some(first)).is_err());
        let second = simulate(None).unwrap();
        assert_eq!(second.version, "1.100.0");
        assert_eq!(simulate(Some(second)).unwrap().version, "1.101.0");
    }

    #[test]
    #[ignore = "read-only local rustup smoke test"]
    fn inspect_local_rust() {
        let dir = tempfile::tempdir().unwrap();
        let data = manage(Tool::Rust, &Tool::Rust.program().unwrap(), dir.path(), None).unwrap();
        println!("rustc {} ({})", data.version, data.channel);
    }
}

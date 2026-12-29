use std::{
    fs,
    io::Read,
    process::{Command, Stdio},
    sync::{Mutex, mpsc},
    thread,
    time::{Duration, Instant},
};

#[derive(serde::Serialize)]
pub struct Output {
    compiled: bool,
    success: bool,
    stdout: String,
    stderr: String,
}

const MAX_OUTPUT: u64 = 32 * 1024;
static RUNNER: Mutex<()> = Mutex::new(());

// Drain both pipes concurrently so a verbose program can't block the other one.
fn capture(mut pipe: impl Read + Send + 'static) -> mpsc::Receiver<String> {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let mut buf = Vec::new();
        let _ = pipe.by_ref().take(MAX_OUTPUT + 1).read_to_end(&mut buf);
        let truncated = buf.len() as u64 > MAX_OUTPUT;
        buf.truncate(MAX_OUTPUT as usize);
        let mut text = String::from_utf8_lossy(&buf).into_owned();
        if truncated {
            text.push_str("\n…输出已截断");
        }
        let _ = tx.send(text);
        // Keep the pipe open so truncating the preview doesn't break println!.
        if truncated {
            let _ = std::io::copy(&mut pipe, &mut std::io::sink());
        }
    });
    rx
}

fn execute(cmd: &mut Command, compile: bool) -> Result<Output, String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    let mut child = cmd
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|err| {
            if compile {
                format!("无法启动 rustc，请安装 Rust 工具链并检查 PATH。{err}")
            } else {
                format!("无法启动练习程序。{err}")
            }
        })?;
    let out = capture(child.stdout.take().unwrap());
    let err = capture(child.stderr.take().unwrap());
    let limit = if compile { 30 } else { 5 };
    let start = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if start.elapsed() < Duration::from_secs(limit) => {
                thread::sleep(Duration::from_millis(25));
            }
            result => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(match result {
                    Err(error) => error.to_string(),
                    _ => format!(
                        "{}超过 {limit} 秒，已停止。",
                        if compile { "编译" } else { "运行" }
                    ),
                });
            }
        }
    };
    let read = |rx: mpsc::Receiver<String>| {
        rx.recv_timeout(Duration::from_millis(500))
            .unwrap_or_default()
    };
    Ok(Output {
        compiled: !compile || status.success(),
        success: status.success(),
        stdout: read(out),
        stderr: read(err),
    })
}

fn run(source: String, test: bool) -> Result<Output, String> {
    let _guard = RUNNER
        .try_lock()
        .map_err(|_| "上一个 Rust 任务仍在执行，请稍候再试。")?;
    if source.len() > 128 * 1024 {
        return Err("单次练习源码最多 128 KiB。".into());
    }
    let dir = tempfile::Builder::new()
        .prefix("momacode-")
        .tempdir()
        .map_err(|e| e.to_string())?;
    let exe = dir
        .path()
        .join(format!("exercise{}", std::env::consts::EXE_SUFFIX));
    fs::write(dir.path().join("main.rs"), source).map_err(|e| e.to_string())?;
    let mut compiler = Command::new("rustc");
    compiler.current_dir(dir.path()).args([
        "--edition=2024",
        "--error-format=short",
        "--color=never",
        "-C",
        "debuginfo=0",
    ]);
    if test {
        compiler.arg("--test");
    }
    compiler.arg("main.rs").arg("-o").arg(&exe);
    let build = execute(&mut compiler, true)?;
    if !build.success {
        return Ok(build);
    }
    let mut program = Command::new(exe);
    program.current_dir(dir.path());
    if test {
        program.args(["--test-threads=1", "--color=never"]);
    }
    let mut output = execute(&mut program, false)?;
    output.stderr.insert_str(0, &build.stderr);
    Ok(output)
}

#[tauri::command]
pub async fn rust_exercise(
    window: tauri::WebviewWindow,
    source: String,
    test: bool,
) -> Result<Output, String> {
    if window.label() != "main" {
        return Err("仅学习主窗口可启动 Rust 练习。".into());
    }
    tauri::async_runtime::spawn_blocking(move || run(source, test))
        .await
        .map_err(|e| e.to_string())?
}

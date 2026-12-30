use std::{
    fs,
    io::{Read, Seek, Write},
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

fn execute(cmd: &mut Command, compiler: Option<&str>, input: &str) -> Result<Output, String> {
    let compile = compiler.is_some();
    let stdin = if input.is_empty() {
        Stdio::null()
    } else {
        let mut file = tempfile::tempfile().map_err(|e| e.to_string())?;
        file.write_all(input.as_bytes())
            .and_then(|_| file.rewind())
            .map_err(|e| e.to_string())?;
        Stdio::from(file)
    };
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    let mut child = cmd
        .stdin(stdin)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|err| {
            if let Some(name) = compiler {
                format!("无法启动 {name}，请安装对应工具链并检查 PATH。{err}")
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

enum Language {
    Rust(bool),
    C,
    Cpp,
}

fn run(source: String, language: Language, inputs: Vec<String>) -> Result<Vec<Output>, String> {
    let _guard = RUNNER
        .try_lock()
        .map_err(|_| "上一个编译任务仍在执行，请稍候再试。")?;
    if inputs.is_empty() || inputs.len() > 6 || inputs.iter().any(|s| s.len() > 16384) {
        return Err("请提供 1 到 6 组输入，每组最多 16 KiB。".into());
    }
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
    let (name, file, standard) = match language {
        Language::Rust(_) => ("rustc", "main.rs", "--edition=2024"),
        Language::C => ("clang", "main.c", "-std=c17"),
        Language::Cpp => ("clang++", "main.cpp", "-std=c++20"),
    };
    let test = matches!(language, Language::Rust(true));
    fs::write(dir.path().join(file), source).map_err(|e| e.to_string())?;
    let mut compiler = Command::new(name);
    compiler.current_dir(dir.path()).arg(standard);
    if matches!(language, Language::Rust(_)) {
        compiler.args(["--error-format=short", "--color=never", "-C", "debuginfo=0"]);
    } else {
        compiler.args([
            "-Wall",
            "-Wextra",
            "-pedantic",
            "-fno-color-diagnostics",
            "-fdiagnostics-format=clang",
        ]);
        #[cfg(windows)]
        compiler.arg("-D_CRT_SECURE_NO_WARNINGS");
        #[cfg(not(windows))]
        compiler.args(["-pthread", "-lm"]);
    }
    if test {
        compiler.arg("--test");
    }
    compiler.arg(file).arg("-o").arg(&exe);
    let build = execute(&mut compiler, Some(name), "")?;
    if !build.success {
        return Ok(vec![build]);
    }
    let mut program = Command::new(exe);
    program.current_dir(dir.path());
    if test {
        program.args(["--test-threads=1", "--color=never"]);
    }
    let mut outputs = Vec::new();
    for input in inputs {
        let mut output = execute(&mut program, None, &input)?;
        if outputs.is_empty() {
            output.stderr.insert_str(0, &build.stderr);
        }
        outputs.push(output);
    }
    Ok(outputs)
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
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = crate::toolchains::RUST
            .try_lock()
            .map_err(|_| "Rust 工具链正忙，请稍后再运行。")?;
        run(source, Language::Rust(test), vec![String::new()])
    })
    .await
    .map_err(|e| e.to_string())?
    .map(|mut outputs| outputs.remove(0))
}

#[tauri::command]
pub async fn c_exercise(
    window: tauri::WebviewWindow,
    source: String,
    cpp: bool,
    inputs: Vec<String>,
) -> Result<Vec<Output>, String> {
    if window.label() != "main" {
        return Err("仅学习主窗口可启动练习。".into());
    }
    let language = if cpp { Language::Cpp } else { Language::C };
    tauri::async_runtime::spawn_blocking(move || run(source, language, inputs))
        .await
        .map_err(|e| e.to_string())?
}

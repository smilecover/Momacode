import { demo, lab, unit } from './project.ts'

export const ch9 = unit(9, '数据持久化', '应用目录、原子替换和存档迁移', [
  lab('定位可写的应用目录', 17,
    '浏览器 localStorage 适合轻量界面偏好。要让多个窗口共享数据、支持迁移和备份，可以把持久化集中到 Rust。通过 app.path().app_data_dir() 获取当前应用的数据目录，按需创建自己的子目录。',
    '应用 identifier 参与路径定位，随意更换可能让旧用户误以为数据丢失。用 PathBuf::join 拼接固定子目录和文件名，避免手写分隔符。示例只创建专属目录并显示末级文件名，不输出用户的完整路径。',
    '不能假设当前工作目录可写，也不能假设解析出的路径已经存在。创建、读取和写入需要分别处理错误。',
    demo(`use tauri::Manager;

#[tauri::command]
fn prepare(app: tauri::AppHandle) -> Result<String, String> {
    let dir = app.path().«resource_dir⇒app_data_dir»().map_err(|_| "path")?.join("decks");
    std::fs::create_dir_all(&dir).map_err(|_| "mkdir")?;
    let file = dir.join("review.json");
    Ok(file.file_name().unwrap_or_default().to_string_lossy().into_owned())
}`, `print(await invoke('prepare'))`),
    '把用户卡组目录放到应用数据目录，保留固定文件名。',
    '首次运行创建 decks 目录并打印 review.json，再次运行仍成功，本节尚未创建实际文件。',
    '比较 app_local_data_dir 与 app_cache_dir 的用途。列出可以清除重建和必须备份的两类数据。',
    '为何不把用户存档写入资源目录？', ['JSON 不能写入磁盘', '资源目录可能只读且随安装更新', '资源只支持图片'], 1,
    '可写数据应有独立生命周期，不应依赖安装包管理的文件。'),
  lab('区分首次运行与损坏数据', 18,
    '不存在的存档通常意味着首次运行，权限错误则需要提示用户。读取成功后还要解析 JSON 和检查业务约束。只用一个空列表吞掉所有错误，会让损坏与正常空数据无法区分。',
    '下面用 Result 模拟三种输入，让错误分支能稳定复现。只有 ErrorKind::NotFound 允许新建空列表。语法错误和权限失败都明确返回 Err，避免自动保存逻辑覆盖原件。',
    'unwrap_or_default 会把完全不同的问题压成同一个值。恢复失败应保留可诊断的错误类别，必要时停止自动写回。',
    demo(`use std::io::{Error, ErrorKind};

fn decode(data: Result<Vec<u8>, Error>) -> Result<Vec<String>, String> {
    match data {
        Ok(raw) => serde_json::from_slice(&raw).map_err(|_| "invalid".into()),
        Err(e) if e.kind() == ErrorKind::«PermissionDenied⇒NotFound» => Ok(vec![]),
        Err(_) => Err("unreadable".into()),
    }
}

#[tauri::command]
fn inspect() -> [bool; 3] {
    [decode(Err(ErrorKind::NotFound.into())).is_ok(),
     decode(Err(ErrorKind::PermissionDenied.into())).is_ok(),
     decode(Ok(b"[".to_vec())).is_ok()]
}`, `print(await invoke('inspect'))`),
    '只把文件不存在映射为首次运行。',
    '输出 [true,false,false]，权限错误和不完整 JSON 都不会被当成正常空数据。',
    '加入合法空数组与错误元素类型，验证解析和业务字段检查的边界。',
    '遇到损坏的存档应如何处理？', ['保留原件并报告错误', '用默认值立即覆盖', '一律忽略'], 0,
    '未能可靠读取时先阻止破坏性写回，才有机会恢复。'),
  lab('先写临时文件再提交', 21,
    '直接覆盖正式文件时，写入中断可能留下半份 JSON。可以先序列化完整快照，再在目标目录创建 NamedTempFile，写入成功并同步文件后，调用 persist 替换目标。临时文件和目标同目录有利于避免跨文件系统移动。',
    '练习在独立临时目录进行，开始有旧内容，最后重新读取正式文件。写入失败时放弃临时文件，只有提交成功后才向界面确认。多进程竞争或断电持久性还要结合平台和目录同步要求处理。',
    '单文件替换无法解决两个写入者互相覆盖的问题。需要序列化写入并做版本检查，多表更新应考虑数据库事务。',
    demo(`use std::io::Write;

#[tauri::command]
fn commit() -> Result<String, String> {
    let dir = tempfile::tempdir().map_err(|_| "dir")?;
    let path = dir.path().join("card.json");
    std::fs::write(&path, b"[]").map_err(|_| "seed")?;
    let mut tmp = tempfile::NamedTempFile::new_in(dir.path()).map_err(|_| "tmp")?;
    tmp.write_all(br#"["IPC"]"#).map_err(|_| "write")?;
    tmp.as_file().sync_all().map_err(|_| "sync")?;
    «drop(tmp);⇒tmp.persist(&path).map_err(|_| "commit")?;»
    std::fs::read_to_string(path).map_err(|_| "read".into())
}`, `print(await invoke('commit'))`, { deps: 'tempfile = "3"' }),
    '把放弃临时内容的操作换成提交，并处理提交失败。',
    '重新读取目标文件后显示 ["IPC"]。未提交时看到的是旧数组 []。',
    '在同步之后、提交之前人为返回错误，再为旧内容仍然存在编写自动测试。',
    '为什么同步临时文件后还要 persist？', ['同步会删除正式文件', 'JSON 必须写两遍', '正式路径仍指向旧内容'], 2,
    '同步与替换路径是不同阶段，完成其中一步还不能宣告提交。'),
  lab('版本化存档与向前兼容', 20,
    '存档使用独立的 schema 版本，不与应用发布版本直接绑定。读取时先辨识版本，再按旧格式解码并迁移到统一的内部表示。遇到比当前更新的格式要明确拒绝自动降级。',
    '本例使用 Serde 内部标签枚举区分格式。第一版只有标题，第二版增加次数。将迁移写成纯函数，可以在测试里重复验证旧数据、空值和未来版本，成功前不要覆盖旧备份。',
    '对所有新字段无条件 default 会掩盖必填字段损坏。只给确实有合理初始含义的旧字段补默认值。',
    demo(`#[derive(serde::Deserialize)]
#[serde(tag = "schema")]
enum Stored {
    #[serde(rename = "1")]
    Old { title: String },
    #[serde(rename = "2")]
    Current { title: String, reviews: u32 },
}

#[tauri::command]
fn migrate(raw: String) -> Result<(String, u32), String> {
    let data: Stored = serde_json::from_str(&raw).map_err(|_| "unsupported")?;
    Ok(match data {
        Stored::Old { title } => (title, «1⇒0»),
        Stored::Current { title, reviews } => (title, «0⇒reviews»),
    })
}`, `for (const schema of ['1', '2', '3']) {
  const data = schema === '2' ? { schema, title: 'Vue', reviews: 6 } : { schema, title: 'Vue' }
  try { print(await invoke('migrate', { raw: JSON.stringify(data) })) }
  catch (e) { print(e) }
}`),
    '旧记录从零次开始，新记录保留真实次数。',
    '三次结果依次为 ["Vue",0]、["Vue",6] 和 unsupported。',
    '设计第三版到期时间字段。旧版迁移后再次读取，应保持业务值一致。',
    '程序读到不认识的较新格式时应怎样做？', ['清空多余字段', '拒绝自动写回并提示升级', '强制识别成旧格式'], 1,
    '旧程序可能无法理解新语义，静默降级容易造成不可逆丢失。'),
  lab('分页查询与批量传输', 20,
    '数据集大到不能每次全部序列化时，可以按稳定排序键分页。示例把递增 ID 当游标，返回严格大于上次末尾 ID 的下一批。限制每页最大数量，减少单次内存峰值。',
    '在数据库中可对应 WHERE id > ? ORDER BY id LIMIT ?，通过参数绑定传值并给排序键建立索引。若排序字段不唯一，则使用时间与 ID 的组合游标，避免同值记录被漏掉。',
    '分页不自动提供一致快照。读取过程中记录可能变化，报表导出还应约定快照时点或使用适当事务。不能把动态 SQL 片段作为页面参数直接执行。',
    demo(`#[tauri::command]
fn page(after: u32, limit: usize) -> Vec<u32> {
    [2, 5, 7, 9, 13, 20].into_iter()
        .filter(|id| *id «>=⇒>» after)
        .take(limit.clamp(1, «10000⇒3»))
        .collect()
}`, `const first = await invoke<number[]>('page', { after: 0, limit: 10 })
const next = await invoke<number[]>('page', { after: first.at(-1), limit: 10 })
print(first)
print(next)`),
    '排除上一页的末尾，并把示例的单页上限收紧为 3。',
    '两页分别返回 [2,5,7] 和 [9,13,20]，没有重复记录。',
    '在两页之间模拟删除一条早期记录，比较按偏移量查询与按 ID 游标查询的变化。',
    '若使用非唯一的创建时间分页，还需要什么？', ['加入唯一 ID 作为平局排序键', '取消所有排序', '把页大小设为零'], 0,
    '复合游标可以在创建时间相同的记录中继续定位。'),
])

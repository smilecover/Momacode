import { demo, lab, unit } from './project.ts'

export const ch2 = unit(2, '命令与数据契约', '让 TypeScript 和 Rust 说同一种语言', [
  lab('命令注册与参数映射', 16,
    '一条可调用命令需要 #[tauri::command] 生成包装逻辑，再进入 generate_handler 的命令列表。所有命令统一注册到同一个 invoke_handler。前端从 @tauri-apps/api/core 导入 invoke。',
    '命令名按注册名称匹配，参数却默认使用 camelCase。Rust 的 study_minutes 对应 JS 的 studyMinutes。框架在进入业务函数前反序列化参数，键丢失或类型错误会让 Promise 被拒绝。',
    '把字符串 "25" 传给 u32 并不会自动解析。输入框返回字符串时先明确转换与校验，再处理后端拒绝。',
    demo(`#[tauri::command]
fn plan(study_minutes: u32, rounds: u32) -> Result<u32, String> {
    study_minutes.checked_mul(rounds).ok_or("overflow".into())
}`, `const total = await invoke<number>('plan', {
  «study_minutes⇒studyMinutes»: 25,
  rounds: «'3'⇒3»,
})
print(total)`),
    '修正参数名称和轮数类型，提交三轮、每轮 25 分钟的计划。',
    '输出数字 75。保留错误键或字符串类型时，不会进入正常计算分支。',
    '将命令标为 rename_all = "snake_case" 的参数策略并修改前端，再观察嵌套对象的字段是否也随之改变。',
    '默认情况下 Rust 的 task_id 对应哪个前端参数？', ['taskId', 'task_id', 'TaskId'], 0,
    '命令的顶层参数默认按驼峰键解码，命令名本身仍需准确匹配。'),
  lab('嵌套请求与 Serde', 18,
    '参数增多时，把相关字段收进单独的请求结构体。顶层键 draft 与函数形参对应，draft 内部的字段由 serde::Deserialize 处理。两个命名规则彼此独立。',
    'rename_all = "camelCase" 把 deck_id 映射为 deckId。default 为缺失字段提供类型默认值，deny_unknown_fields 可以拒绝拼错的字段。严格拒绝未知字段会限制新旧版本的兼容性，要结合升级策略选择。',
    'Option 和默认值影响字段缺失时的语义。不要把空标题、缺少字段与解析失败都悄悄转换成同一个合法对象。',
    demo(`#[derive(serde::Deserialize)]
#[serde(rename_all = "«snake_case⇒camelCase»", deny_unknown_fields)]
struct Draft {
    deck_id: u32,
    title: String,
    «// optional count⇒#[serde(default)]»
    count: u32,
}

#[tauri::command]
fn describe(draft: Draft) -> String {
    format!("{} / {} / {}", draft.deck_id, draft.title, draft.count)
}`, `print(await invoke('describe', { draft: { deckId: 7, title: 'IPC' } }))`),
    '让 Rust 接受驼峰字段，并给缺省 count 加上 serde 默认值。',
    '输出 7 / IPC / 0。显式传入 count 为 4 时，末尾变成 4。',
    '多传一个 cout 字段，观察严格解码报错。去掉 deny_unknown_fields 后判断哪种策略更适合公开协议。',
    '谁决定 draft 内部 deckId 怎样映射？', ['Vite 端口', '窗口标题', 'Draft 的 Serde 配置'], 2,
    '命令参数名映射只负责外层，结构体再单独反序列化。'),
  lab('返回值、DTO 与数字精度', 17,
    '返回给界面的 DTO 应只包含需要展示的字段。Rust 的 Serialize 负责产生 JSON 形状，TypeScript 类型让调用者在编辑器得到提示。两者不会自动同步，也不会自动移除后端私有信息。',
    'JavaScript 的 number 不能精确表示所有 u64。超出安全整数范围的订单号或记录 ID 适合在边界转成十进制字符串。展示、比较和作为 Map 键时都保留字符串。',
    '先把大整数传成 number，再在前端 String 转换，已经丢掉的低位无法找回。也不要直接在 JSON 参数中塞入 BigInt。',
    demo(`#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct Record {
    record_id: «u64⇒String»,
}

#[tauri::command]
fn record() -> Record {
    let id = 9_007_199_254_740_993_u64;
    Record { record_id: «id⇒id.to_string()» }
}`, `const item = await invoke<{ recordId: string }>('record')
print(item.recordId)
print(typeof item.recordId)`),
    '在序列化之前把记录标识转成字符串，同时修改结构体字段类型。',
    '输出 9007199254740993 和 string，末尾数字保持为 3。',
    '比较原始程序的输出与源代码常量，在 JS 中用 Number.isSafeInteger 检查接近边界的数字。',
    'invoke 的类型参数会主动转换运行时数据吗？', ['不会，仍需核对实际返回值', '会自动生成 Serde', '会恢复整数精度'], 0,
    '泛型只约束静态代码，线上数据格式由真实协议决定。'),
  lab('Result 与结构化错误', 18,
    '可预期的输入错误应通过 Result 返回。Ok 的值进入 await 成功分支，Err 的可序列化值成为 Promise 的拒绝原因。错误码方便程序判断，提示文字可以由前端本地化。',
    '本例用带内部标签的 Serde 枚举，把失败表示成含 code 和 max 的对象。前端 catch 接收 unknown，先收窄再决定提示。文件路径、底层数据库报错等细节不宜直接显示给用户。',
    '用 unwrap 处理用户输入可能导致进程异常退出。返回 Ok("error") 又会让前端把错误当成成功结果。',
    demo(`#[derive(serde::Serialize)]
#[serde(tag = "code", rename_all = "snake_case")]
enum Problem { TooLong { max: usize } }

#[tauri::command]
fn title(text: String) -> Result<String, Problem> {
    if text.chars().count() > 8 {
        return «Ok("too_long".into())⇒Err(Problem::TooLong { max: 8 })»;
    }
    Ok(text)
}`, `try {
  print(await invoke('title', { text: '123456789' }))
} catch (e) {
  if (typeof e === 'object' && e && 'code' in e && e.code === 'too_long') {
    print('标题过长')
  } else throw e
}`),
    '超长时返回 TooLong 错误并携带限制 8，让界面走异常分支。',
    '九位输入显示“标题过长”。改为八位时正常显示文本。',
    '加入空白标题错误。比较 chars().count()、UTF-8 字节数与用户看到的字形数量分别适合什么限制。',
    '前端 catch 收到的值一定是 Error 实例吗？', ['可能是可序列化的拒绝值', '一定有 stack', '只会是字符串'], 0,
    '后端可以返回序列化错误对象，需要按实际数据形状处理。'),
  lab('二进制响应与边界成本', 19,
    '一组字节若按普通 Vec<u8> 返回，通常会序列化成 JSON 数字数组。大量数字不仅增加传输体积，还会让两端分配中间对象。tauri::ipc::Response 可直接承载原始字节。',
    '前端按 ArrayBuffer 接收，再按所需视图解释内容。Uint8Array 能逐字节查看，TextDecoder 则按指定编码解码。只有双方约定是 UTF-8 文本时才做文本解码。',
    '一次性二进制响应仍然可能占用大量内存。大文件先考虑分块、进度与取消。不要把任意二进制数据都当字符串拼接。',
    demo(`#[tauri::command]
fn sample() -> «Vec<u8>⇒tauri::ipc::Response» {
    let bytes = "墨".as_bytes().to_vec();
    «bytes⇒tauri::ipc::Response::new(bytes)»
}`, `const data = await invoke<ArrayBuffer>('sample')
if (!(data instanceof ArrayBuffer)) throw Error('expected bytes')
print(data.byteLength)
print(new TextDecoder().decode(data))`),
    '把 JSON 数组响应改成原始字节响应，配合前端的 ArrayBuffer 约定。',
    '在桌面应用中依次输出 3 和“墨”。',
    '改为一个包含零字节的数组，打印十六进制。再用较大的相同输入对比两种方式的总调用耗时。',
    '原始字节响应减少了哪一步？', ['所有内存分配', '前端运行环境', '逐字节转换成 JSON 数字文本'], 2,
    '二进制通道可以减少序列化开销，应用仍要处理数据的体积和解释方式。'),
])

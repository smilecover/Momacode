import { demo, lab, unit } from './project.ts'

export const ch5 = unit(5, '事件与流式通信', '监听、Channel 与协作取消', [
  lab('订阅先于触发', 18,
    '命令适合一次请求与一次回应，事件适合通知可能有多个观察者的变化。Rust 导入 Emitter 后可从 AppHandle 发事件，TypeScript 的 listen 返回一个异步取得的解除监听函数。',
    '先等待 listen 成功，再调用命令。处理函数读取 event.payload。这里用一次性的接收确认等待事件到达，并在 finally 移除监听。如此即使命令失败也不会留下多余监听器。',
    '事件没有历史重放。若启动阶段就要展示数据，先建立订阅并请求当前快照，再按版本处理随后到达的通知。',
    demo(`use tauri::Emitter;

#[tauri::command]
fn publish(app: tauri::AppHandle) -> Result<(), String> {
    app.emit("deck-changed", 3u32).map_err(|e| e.to_string())
}`, `let received!: (n: number) => void
const message = new Promise<number>(resolve => { received = resolve })
const off = await listen<number>('deck-changed', event => received(event.payload))
try {
  await invoke('publish')
  print(«'sent'⇒await message»)
} finally {
  «// unsubscribe⇒off()»
}`, { imports: "import { listen } from '@tauri-apps/api/event'" }),
    '打印事件实际携带的数字，并在本次操作结束时注销监听。',
    '每次点击只输出一次 3。发送成功与前端收到数据由两处代码分别确认。',
    '给等待消息的 Promise 增加超时并清理计时器。把发送端事件名临时改错，检查是否能恢复按钮。',
    '为什么触发命令前要等待 listen？', ['注册完成前的事件可能错过', '事件会缓存到下次启动', '必须先创建文件'], 0,
    '监听注册本身异步，先发送无法保证先收到。'),
  lab('处理组件卸载时的订阅竞态', 19,
    'Vue 页面离开时需要移除长期监听。listen 异步返回，如果注册尚未完成组件就卸载，普通的 off 可选调用可能只看到 undefined。之后才返回的监听器就失去清理机会。',
    '用一个 disposed 标志记录组件已经离开。注册完成后先检查标志，若已卸载立即释放，否则保存取消函数。整个状态只属于这个组件实例，重新挂载时应重新初始化。',
    '生命周期钩子需要在 setup 阶段同步注册。不要等多个 await 后才调用 onUnmounted，也不要把所有组件的解除监听函数共用一个全局变量。',
    demo('', '', { web: `<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { listen, emit } from '@tauri-apps/api/event'
const count = ref(0)
const ready = ref(false)
let disposed = false
let off: (() => void) | undefined
onMounted(async () => {
  const stop = await listen('reviewed', () => count.value++)
  if (disposed) return «undefined⇒stop()»
  off = stop
  ready.value = true
})
onUnmounted(() => {
  disposed = «false⇒true»
  off?.()
})
</script>
<template>
  <main><button :disabled="!ready" @click="emit('reviewed')">复习 {{ count }}</button></main>
</template>` }),
    '修复卸载标记，并在注册晚于卸载完成时立即调用 stop。',
    '注册成功后每次点击计数增加 1。若组件提前卸载，迟到的注册也能被解除。',
    '把按钮拆成子组件，用 v-if 高频挂载和卸载。给回调加日志，确认重新进入后只执行一次。',
    '只写 off?.() 可能遗漏哪种情况？', ['卸载时还没拿到取消函数', '用户没有按键', '窗口最大化'], 0,
    '注销动作需要同时覆盖注册已完成与仍在等待两条时间线。'),
  lab('定向事件与消息边界', 18,
    '广播适合公开的轻量通知。多个窗口都订阅同名事件时，可通过 emit_to 指定目标。在这里使用主 WebView 的标签发送，前端通过当前 WebViewWindow 对象的 listen 注册对应监听。',
    '区分发送完成和业务处理完成。emit_to 返回成功只说明派发过程没有报告错误，不能证明对方已经把数据写入磁盘。需要确认时可以用命令和请求编号设计回执。',
    '目标标签只用于路由。事件载荷仍需校验，敏感数据优先由经过授权的命令按需读取，不要把秘密放进广播消息。',
    demo(`use tauri::Emitter;

#[tauri::command]
fn focus_deck(app: tauri::AppHandle) -> Result<(), String> {
    app.emit_to("«preferences⇒main»", "deck-focus", "Rust")
        .map_err(|e| e.to_string())
}`, `const win = getCurrentWebviewWindow()
let accept!: (v: string) => void
const got = new Promise<string>(resolve => { accept = resolve })
const off = await win.listen<string>('deck-focus', e => accept(e.payload))
try {
  await invoke('focus_deck')
  const timeout = new Promise<string>(r => setTimeout(() => r('timeout'), 1500))
  print(await Promise.race([got, timeout]))
} finally { off() }`, { imports: "import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'" }),
    '把事件投递到配置中的主窗口，保留原事件名。',
    '主窗口显示 Rust。使用没有订阅者的标签时可通过超时分支识别未收到消息。',
    '创建第二个标签不同的窗口，在两个窗口都注册定向监听，再对比广播与单目标派发。',
    '成功发送事件能保证接收方完成存档吗？', ['可以保证写盘', '会自动重试至成功', '不能，业务完成需要回执'], 2,
    '消息送出与业务提交处在不同阶段。'),
  lab('Channel 传递进度流', 20,
    '当一条命令有许多有序中间结果时，Channel 可以把这条调用与专属接收函数关联起来。前端创建 Channel 并先设置 onmessage，再把它作为 invoke 参数发送。Rust 收到 ipc::Channel<T>。',
    '本例连续发送四个百分比，用最后一个消息作为流结束的约定。每次 send 都要处理错误。更复杂的任务可用带标签的枚举区分开始、批次、结束和失败，避免把业务状态塞进特殊数字。',
    '流式发送不会自动限制前端渲染次数。高频进度可以合并成批次或按帧刷新，还要设计断开与背压策略。',
    demo(`#[tauri::command]
fn transfer(progress: tauri::ipc::Channel<u32>) -> Result<(), String> {
    for part in 1..=4 {
        progress.send(«part * 20⇒part * 25»).map_err(|e| e.to_string())?;
    }
    Ok(())
}`, `const progress = new Channel<number>()
progress.onmessage = value => print(value + '%')
await invoke('transfer', { progress })`, { imports: "import { Channel } from '@tauri-apps/api/core'" }),
    '修正进度换算，让四个等量批次最终到达 100%。',
    '按顺序看到 25%、50%、75%、100%。',
    '改成结构体，加入已处理条数与总数。测试总数为零时如何明确表示完成且不做除法。',
    '对一次调用的有序中间结果优先选什么？', ['全局变量轮询', 'Channel', '应用版本号'], 1,
    'Channel 绑定本次调用，适合有序传递多个中间结果。'),
  lab('协作取消与任务所有权', 22,
    '前端不再等待 Promise，并不会终止原生任务。让任务在安全点主动读取取消标志，完成当前小步后退出。这里用单个作业演示，启动和取消是不同命令，返回值表示真正处理的步数。',
    'Arc 把标志与阻塞任务共享，AtomicBool 允许跨线程检查。只传递独立布尔值时 Relaxed 足够表达这里的需求。借用 State 仅用于克隆句柄，不把守卫带入线程。第二次运行先重置标志。',
    '真实多窗口需要按任务 ID 分配独立标志并验证归属，不能让一个窗口取消其他窗口的任务。已经提交的写入也不会因取消而自动回滚。',
    demo(`use std::sync::{Arc, atomic::{AtomicBool, Ordering}};
type Flag = Arc<AtomicBool>;

#[tauri::command]
fn signal(flag: tauri::State<'_, Flag>, cancel: bool) {
    flag.store(«false⇒cancel», Ordering::Relaxed);
}

#[tauri::command]
async fn work(flag: tauri::State<'_, Flag>) -> Result<u32, String> {
    let shared = Arc::clone(flag.inner());
    tauri::async_runtime::spawn_blocking(move || {
        let mut done = 0;
        for _ in 0..40 {
            if shared.load(Ordering::Relaxed) { break; }
            std::thread::sleep(std::time::Duration::from_millis(25));
            done += 1;
        }
        done
    }).await.map_err(|_| "worker failed".into())
}`, `await invoke('signal', { cancel: false })
const result = invoke<number>('work')
await new Promise(resolve => setTimeout(resolve, 120))
await invoke('signal', { cancel: true })
print(await result)`, { setup: '        .manage(Arc::new(AtomicBool::new(false)))' }),
    '把前端传来的取消值实际写入共享标志。',
    '正常调度下可在 40 步之前结束，实际完成数随调度变化。移除取消请求则完成全部 40 步。',
    '增加任务编号与独立取消按钮，用两份任务验证取消 A 不会改变 B 的计数。',
    '为什么丢弃 Promise 不能直接停止线程？', ['Rust 会自动终止进程', 'Promise 永远不会完成', '前端等待与后台执行彼此独立'], 2,
    '取消必须通过明确的协议传达到任务，并由工作代码响应。'),
])

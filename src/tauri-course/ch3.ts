import { demo, lab, unit } from './project.ts'

export const ch3 = unit(3, 'Vue 交互与校验', '输入边界、异步竞态与状态恢复', [
  lab('把原生调用收进服务层', 16,
    '一个页面里直接散落命令名，很容易出现同一功能各自转换参数的情况。先在 TypeScript 服务函数集中描述命令名、输入和返回值。页面只传业务值，错误与加载状态留给展示层。',
    '本例 Rust 返回总分钟数，界面想显示小时。调用函数先 await 获取数字，再在界面边界格式化。若其他页面需要原始分钟数，它们仍可复用这条调用，无需从展示字符串反向解析。',
    '别把带单位的文本当作可计算的状态。格式化和舍入可能丢失信息，持久化优先保留原始数量。',
    demo(`#[tauri::command]
fn minutes(sessions: u32) -> u64 {
    u64::from(sessions) * 25
}`, `const requestMinutes = (sessions: number) =>
  invoke<number>('minutes', { sessions })
const minutes = «requestMinutes(3)⇒await requestMinutes(3)»
print((minutes / «100⇒60»).toFixed(2) + ' h')`),
    '等待命令完成，再把三次学习的总分钟数换算成小时。',
    '输出 1.25 h。移除 await 时类型检查可以发现 Promise 不能直接参与算术。',
    '把服务函数移到独立模块，再为另一处页面输出总分钟。检查修改命令名时需要更新几个位置。',
    '为什么在展示层才拼接单位？', ['Rust 无法返回字符串', '其他业务可以复用原始值', 'Vue 不能显示数字'], 1,
    '单位、语言和显示精度可以变化，数据本身仍有独立含义。'),
  lab('运行时验证返回数据', 18,
    '当应用需要读入旧版本数据、插件结果或外部服务响应时，前端声明可能和实际数据不同。将不确定的结果视为 unknown，先确认是非空对象，再逐项判断必需字段。',
    '检查 total 要考虑类型、整数性和取值范围。这里允许零，拒绝负数、浮点数和数字字符串。错位的协议应该报告形状错误，不应把错误对象当作成功的空数据。',
    '仅写 as Report 会跳过静态提示，不执行任何运行时检查。用 if (!total) 还会丢掉合法的零值。',
    demo(`#[tauri::command]
fn report() -> serde_json::Value {
    serde_json::json!({ "total": 0 })
}`, `const response = await invoke<unknown>('report')
if (!response || typeof response !== 'object' || !('total' in response)) {
  throw Error('missing total')
}
const n = response.total
if (typeof n !== 'number' || !Number.isSafeInteger(n) || «n <= 0⇒n < 0») {
  throw Error('invalid total')
}
print(n)`),
    '让零成为合法的总数，保留其他检查。',
    '正常显示 0。将返回值改成字符串 "0" 时显示 invalid total。',
    '构造空对象、负数和小数并记录每次被拒绝的位置，再把判断抽成可测试的类型守卫。',
    '哪种写法能在程序运行时验证输入？', ['as Report', '只声明 interface', '逐项判断类型和范围'], 2,
    '静态声明会在编译后消失，条件判断才会真的运行。'),
  lab('表单、忙碌状态与 finally', 18,
    '用户可能连续点击两次。按钮 disabled 处理界面反馈，事件入口的 busy 判断还要覆盖回车等触发方式。让同一个 submit 统一处理表单，避免多个入口重复调用宿主。',
    '先将输入转为有限整数，再调用命令。这里为了观察失败路径，允许零传入并由 Rust 拒绝。无论参数错误还是命令失败，都必须恢复忙碌状态，否则用户无法纠正后重试。',
    '按钮防重只能限制这个页面。若操作涉及写入，仍应在宿主处理重复请求和多窗口并发。',
    demo(`#[tauri::command]
fn save(minutes: u32) -> Result<u32, String> {
    if minutes == 0 { return Err("分钟数应大于零".into()); }
    Ok(minutes)
}`, '', { web: `<script setup lang="ts">
import { ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
const value = ref('0')
const busy = ref(false)
const status = ref('')
async function submit() {
  if (busy.value) return
  busy.value = true
  try {
    const minutes = Number(value.value)
    if (!Number.isInteger(minutes)) throw Error('请输入整数')
    status.value = String(await invoke<number>('save', { minutes }))
  } catch (e) {
    status.value = String(e)
  } finally {
    busy.value = «true⇒false»
  }
}
</script>
<template>
  <main><form @submit.prevent="submit">
    <input v-model="value" aria-label="分钟">
    <button :disabled="busy">提交</button>
    <p role="status">{{ status }}</p>
  </form></main>
</template>` }),
    '修复失败后按钮一直禁用的问题，让 finally 统一恢复界面。',
    '先提交 0，看到错误后仍可修改，再提交 25 得到 25。',
    '把 Rust 端改为检查 1 到 180，前端同步给出范围提示。再直接调用命令验证后端约束仍然存在。',
    '为什么清理放在 finally？', ['成功与异常都需要恢复状态', '能吞掉所有错误', '能让网络变快'], 0,
    'finally 是离开异步操作前的公共清理位置。'),
  lab('并行调用与部分失败', 17,
    '首页可能同时加载课程摘要和上次进度。若两项互不依赖，可先同时发起请求再等待。Promise.all 在一项拒绝时整体拒绝，Promise.allSettled 则保留每一项的状态和值。',
    '示例让第二个请求稳定失败。按结果中的 status 进行类型收窄，已成功的区域继续展示，失败区域保留重试入口。返回数组按提交顺序排列，和完成先后无关。',
    '一个 Promise 拒绝不会自动取消其他 Rust 工作。对于需要整体成功的写操作，应把事务边界放在宿主，不能依赖多个 Promise 一起等待。',
    demo(`#[tauri::command]
fn section(id: u8) -> Result<String, String> {
    if id == 1 { Ok("课程就绪".into()) } else { Err("进度缺失".into()) }
}`, `const requests = [1, 2].map(id => invoke<string>('section', { id }))
const results = await Promise.«all⇒allSettled»(requests)
for (const r of results) {
  print(r.status === 'fulfilled' ? r.value : '请重试')
}`),
    '等待每一项完成，并保留单项成功或失败的状态。',
    '第一行显示“课程就绪”，第二行显示“请重试”。',
    '将两项请求的先后顺序调换，验证返回数组遵循输入顺序。再讨论一个失败时整页不能展示的业务。',
    '哪种需求适合 allSettled？', ['必须一起提交数据库事务', '各区域可以独立显示', '必须按步骤串行'], 1,
    '逐项状态让成功结果不受其他拒绝影响。'),
  lab('搜索竞态与过期响应', 19,
    '快速输入两个关键词时，旧查询可能更慢。即使请求发起有序，完成也可能乱序。如果每个回调都写入同一个 ref，最后的界面可能显示过期内容。',
    '每次提交先递增序号，再捕获本次序号。响应回来后只允许当前最新一轮更新状态。练习用可控的前端延时还原先发后到，真实网络和磁盘查询也能产生相同情况。',
    '只给成功分支加判断还不够，过期错误和 finally 也可能把新一轮的状态覆盖。序号守卫也不会停止宿主中已经开始的运算。',
    demo(`#[tauri::command]
fn search(term: String) -> String { term }`, `let latest = 0
async function query(term: string, lag: number) {
  const id = ++latest
  const answer = await invoke<string>('search', { term })
  await new Promise(resolve => setTimeout(resolve, lag))
  if (id «===⇒!==» latest) return
  print(answer)
}
await Promise.all([query('Ta', 150), query('Tauri', 5)])`),
    '丢弃旧请求的返回结果，只让最近发出的查询展示内容。',
    '只输出 Tauri，即使第一个查询在最后才结束。',
    '交换两个延迟，验证结果与发起顺序一致。再让旧请求抛错，增加同样的错误状态保护。',
    '搜索防抖能否完全消除响应乱序？', ['能，延时后永远串行', '不能，已经发出的请求仍可能乱序', '能，浏览器会取消 Rust'], 1,
    '防抖减少发起次数，序号或取消策略处理已发出的操作。'),
])

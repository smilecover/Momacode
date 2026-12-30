import { invoke, isTauri } from '@tauri-apps/api/core'
import { reactive } from 'vue'
import { installing } from './updates'

export const desktop = isTauri() && !['ios', 'android'].includes(import.meta.env.TAURI_ENV_PLATFORM)
  && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
export const tools = {
  rust: {
    name: 'Rust', command: 'rustup update stable --no-self-update',
    scope: '仅更新 rustup 已安装的 stable 及其组件。保留默认工具链和项目中的 rust-toolchain.toml，锁定旧版本的项目仍用原版本。',
  },
  tauri: {
    name: 'Tauri CLI', command: 'npm install --global @tauri-apps/cli@<2.x 正式版> --ignore-scripts --no-audit --no-fund',
    scope: '使用 npm 管理全局 @tauri-apps/cli。选择最新的 2.x 正式版，安装后可在终端使用 tauri 命令。',
  },
  'tauri-cargo': {
    name: 'Tauri CLI', command: 'cargo install tauri-cli --version "^2.0.0" --locked',
    scope: '使用 Cargo 编译安装 tauri-cli 2.x，完成后可使用 cargo tauri 命令。需要可用的 Rust 编译器与构建环境，首次编译可能需要较长时间。',
  },
  flutter: {
    name: 'Flutter / Dart', command: 'flutter upgrade',
    scope: '更新当前 stable 或 beta 渠道的 Flutter 和内置 Dart。独立安装的 Dart 请通过原安装工具更新。',
  },
  typescript: {
    name: 'TypeScript', command: 'npm install --global typescript@<新版> --ignore-scripts --no-audit --no-fund',
    scope: '查询 npm 的 latest，仅升级已全局安装的 TypeScript 正式版。项目中的版本和锁文件保持原样。',
  },
}
type Tool = keyof typeof tools
type Installation = { version: string, channel: string, path: string, extra: string }
type Job = { tool: Tool, busy: '' | 'inspect' | 'update', current?: Installation, message: string, error: string }
export const job = reactive<Job>({ tool: 'rust', busy: '', message: '', error: '' })

export async function inspect(tool: Tool, confirm = false) {
  if (!desktop || job.busy || installing.value || (confirm && (!job.current || job.tool !== tool))) return
  job.tool = tool
  job.busy = confirm ? 'update' : 'inspect'
  job.error = job.message = ''
  const confirmed = confirm ? job.current : null
  if (!confirm) job.current = undefined
  try {
    const data = await invoke<Installation>('manage_toolchain', { tool, confirmed })
    job.current = data
    if (confirmed) {
      if (!confirmed.version) job.message = '安装完成，已复查版本 ' + data.version
      else job.message = data.version === confirmed.version
        ? '检查完成，版本未变化。' : '更新完成，已复查版本 ' + confirmed.version + ' → ' + data.version
    }
  } catch (e) {
    job.current = undefined
    job.error = String(e)
  } finally { job.busy = '' }
}

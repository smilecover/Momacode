import { chapter, type Lesson } from '../course.ts'

export type Files = Record<string, string>
type Example = {
  setup?: string
  imports?: string
  deps?: string
  hooks?: string
  web?: string
  permissions?: unknown[]
  security?: Record<string, unknown>
  windows?: Record<string, unknown>[]
  bundle?: Record<string, unknown>
  extra?: Files
}
const json = (obj: unknown) => JSON.stringify(obj, null, 2)
const indent = (body: string) => body.split('\n').map(s => s && '  ' + s).join('\n')
const shell = `<script setup lang="ts">
import { ref } from 'vue'
import { run } from './run'

const output = ref<string[]>([])
const busy = ref(false)
function print(value: unknown) {
  output.value.push(typeof value === 'string' ? value : JSON.stringify(value))
}
async function start() {
  if (busy.value) return
  output.value = []
  busy.value = true
  try { await run(print) }
  catch (e) { print(e instanceof Error ? e.message : e) }
  finally { busy.value = false }
}
</script>

<template>
  <main>
    <h1>小墨实验室</h1>
    <button :disabled="busy" @click="start">{{ busy ? '处理中…' : '运行实验' }}</button>
    <pre aria-live="polite">{{ output.join('\\n') }}</pre>
  </main>
</template>`

export function demo(rust: string, js: string, options: Example = {}): Files {
  const commands = [...rust.matchAll(/#\[tauri::command[^\]]*\]\s*(?:pub )?(?:async )?fn (\w+)/g)].map(m => m[1])
  const main = [rust, `#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()${options.setup ? '\n' + options.setup : ''}${commands.length ? `
        .invoke_handler(tauri::generate_handler![${commands.join(', ')}])` : ''}
        .run(tauri::generate_context!())
        .expect("cannot start lab");
}`].filter(Boolean).join('\n\n')
  const imports = [js.includes('invoke') ? "import { invoke } from '@tauri-apps/api/core'" : '', options.imports].filter(Boolean)
  const run = `${imports.join('\n')}

export async function run(print: (value: unknown) => void) {
${indent(js)}
}`.trim()
  return {
    'src-tauri/src/lib.rs': main,
    ...(!options.web || js ? { 'src/run.ts': run } : {}),
    'src/App.vue': options.web ?? shell,
    'src-tauri/tauri.conf.json': json({
      productName: 'MomaLab', version: '0.1.0', identifier: 'dev.momacode.lab',
      build: {
        beforeDevCommand: 'pnpm dev', devUrl: 'http://localhost:1420',
        beforeBuildCommand: 'pnpm build', frontendDist: '../dist',
      },
      app: {
        windows: options.windows ?? [{ label: 'main', title: 'MomaLab', width: 740, height: 560 }],
        security: {
          capabilities: [{
            identifier: 'primary', windows: ['main'],
            permissions: options.permissions ?? ['core:default'],
          }],
          ...options.security,
        },
      },
      bundle: { active: true, targets: 'all', icon: ['icons/icon.ico', 'icons/icon.png'], ...options.bundle },
    }),
    'src-tauri/Cargo.toml': `[package]
name = "moma-lab"
version = "0.1.0"
edition = "2021"

[lib]
name = "lab_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = "2"

[dependencies]
tauri = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"${options.deps ? '\n' + options.deps : ''}`,
    'src-tauri/src/main.rs': `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    lab_lib::run()
}`,
    'src-tauri/build.rs': 'fn main() { tauri_build::build() }',
    'src/main.ts': `import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
createApp(App).mount('#app')`,
    'src/style.css': `body { color: #143342; background: #eff8fa; font: 16px/1.65 system-ui; margin: 0; }
main { margin: 5vh auto; max-width: 620px; padding: 24px; }
button, input { border-radius: 10px; border: 1px solid #bbdadd; padding: 10px 16px; font: inherit; margin: 4px; }
button { cursor: pointer; color: white; background: #09667b; border: 0; }
button:disabled { opacity: .55; }
pre, article { background: white; white-space: pre-wrap; overflow-wrap: anywhere; border-radius: 14px; padding: 16px; }
article { margin: 12px 0; }
input { max-width: 80%; }`,
    'index.html': `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MomaLab</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>`,
    'package.json': json({
      name: 'moma-lab', private: true, type: 'module', version: '0.1.0',
      scripts: { dev: 'vite', build: 'vue-tsc --noEmit && vite build', tauri: 'tauri' },
      dependencies: { vue: '^3.5.13', '@tauri-apps/api': '^2.13.0' },
      devDependencies: { '@tauri-apps/cli': '^2', '@vitejs/plugin-vue': '^6.0.7', vite: '^8.0.16', typescript: '~6.0.3', 'vue-tsc': '^3.3.5' },
    }),
    'tsconfig.json': json({
      compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, types: ['vite/client'] },
      include: ['src/**/*.ts', 'src/**/*.vue'],
    }),
    'vite.config.ts': `import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig(({ mode }) => {
  const host = loadEnv(mode, '.', 'TAURI_DEV_HOST').TAURI_DEV_HOST
  return {
    plugins: [vue()],
    server: {
      host: host || false,
      port: 1420,
      strictPort: true,
      hmr: host ? { protocol: 'ws', host, port: 1421 } : undefined,
      watch: { ignored: ['**/src-tauri/**'] },
    },
  }
})`,
    ...options.extra,
  }
}

export function lab(
  title: string, minutes: number, explanation: string, detail: string, pitfall: string,
  files: Files, task: string, outcome: string, explore: string,
  question: string, options: [string, string, string], answer: number, reason: string,
): Omit<Lesson, 'id' | 'number' | 'chapter'> {
  const [file, source] = Object.entries(files).find(([, text]) => text.includes('«'))!
  const marks = /«([^\n»]*?)⇒([^\n»]*?)»/g
  const lines = [...new Set([...source.matchAll(marks)].map(m => source.slice(0, m.index).split('\n').length))]
  const code = source.replace(marks, '$1')
  const solution = source.replace(marks, '$2')
  const companions = { ...files }
  delete companions[file]
  return {
    title, minutes, explanation, task, code, question, options, answer, reason,
    tauri: { file, files: companions, detail, pitfall, explore, outcome, solution, line: lines[0], lines },
  }
}

export function unit(...args: Parameters<typeof chapter>) {
  const group = chapter(...args)
  for (const item of group.lessons) {
    const t = item.tauri!
    const config = 'src-tauri/tauri.conf.json'
    const unique = (s: string) => s.replace('dev.momacode.lab"', 'dev.momacode.lab' + item.id.replace('-', 'x') + '"')
    if (t.file === config) {
      item.code = unique(item.code)
      t.solution = unique(t.solution)
    } else t.files[config] = unique(t.files[config])
  }
  return group
}

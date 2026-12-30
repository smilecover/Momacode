<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Download, RefreshCw, Terminal, X } from '@lucide/vue'
import { settings } from '../study'
import { installing } from '../updates'
import { inspect, job, tools } from '../toolchains'
defineEmits<{ dismiss: [] }>()
const tabs = ['rust','tauri','flutter','typescript'] as const
const isTauri = computed(() => job.tool === 'tauri' || job.tool === 'tauri-cargo')
const action = computed(() => job.current?.version === '' ? '安装' : '更新')
onMounted(() => {
  const course = settings.course
  const next = course === 'tauri' ? 'tauri' : course === 'ts' ? 'typescript' : course === 'dart' || course === 'flutter' ? 'flutter' : 'rust'
  if (job.busy || ((job.error || job.message) && (next===job.tool || (next==='tauri' && isTauri.value)))) return
  void inspect(next)
})
</script>

<template>
  <section class="update-pane tool-pane">
    <div class="update-heading">
      <h2>本机工具链</h2>
      <button class="icon-button" aria-label="关闭" @click="$emit('dismiss')"><X /></button>
    </div>
    <div class="tool-choice">
      <button v-for="key in tabs" :key="key" :aria-pressed="key==='tauri' ? isTauri : job.tool===key"
        :disabled="!!job.busy || installing" @click="inspect(key)">{{ tools[key].name }}</button>
    </div>
    <div v-if="isTauri" class="tauri-sources" role="group" aria-label="Tauri CLI 安装渠道">
      <span>安装渠道</span>
      <button :disabled="!!job.busy || installing" :aria-pressed="job.tool==='tauri'" @click="inspect('tauri')">npm</button>
      <button :disabled="!!job.busy || installing" :aria-pressed="job.tool==='tauri-cargo'" @click="inspect('tauri-cargo')">Cargo</button>
    </div>
    <div v-if="job.current" class="update-info">
      <Terminal />
      <div>
        <strong>{{ tools[job.tool].name }} {{ job.current.version || '未安装' }} · {{ job.current.channel }}</strong>
        <p>{{ job.current.path }}</p>
        <p>{{ job.current.extra }}</p>
      </div>
    </div>
    <p v-if="job.error" class="update-error" role="alert">{{ job.error }}</p>
    <p>{{ tools[job.tool].scope }}</p>
    <p v-if="isTauri">两个渠道独立管理，选用一个即可。项目内的 CLI、API 和插件仍由项目的包管理器维护。</p>
    <code v-if="job.current">{{ tools[job.tool].command }}</code>
    <p v-if="installing">请等 Momacode 更新完成。</p>
    <div v-else-if="job.busy" role="status">
      <progress aria-label="正在处理"></progress>
      <p>{{ job.busy === 'update' ? '正在'+action+'，完成后会复查版本。可关闭面板，请保持应用运行。' : '正在读取本机版本…' }}</p>
    </div>
    <template v-else>
      <p v-if="job.message" class="tool-done" role="status">{{ job.message }}</p>
      <button v-if="job.current" class="primary" @click="inspect(job.tool, true)"><Download />确认并{{ action }} {{ tools[job.tool].name }}</button>
      <button class="version-link" @click="inspect(job.tool)"><RefreshCw />重新检测本机版本</button>
    </template>
  </section>
</template>

<style scoped>
.tool-choice { display:flex; padding:4px; border-radius:12px; background:var(--soft); margin:16px 0; }
.tool-choice button { flex:1; font-size:13px; padding:8px 2px; border-radius:9px; white-space:nowrap; }
.tool-choice [aria-pressed=true] { background:var(--paper); color:var(--accent); font-weight:700; }
.tauri-sources { display:flex; align-items:center; gap:5px; margin-bottom:12px; color:var(--text); font-size:13px; }
.tauri-sources span { margin-right:auto; }
.tauri-sources button { padding:6px 14px; border-radius:8px; }
.tauri-sources [aria-pressed=true] { color:var(--accent); font-weight:700; background:var(--tint); }
.update-info > div { min-width:0; overflow-wrap:anywhere; }
code { display:block; background:var(--soft); border-radius:10px; padding:12px; font:13px/1.5 Consolas,monospace; overflow-wrap:anywhere; margin:12px 0; }
.update-error { white-space:pre-line; max-height:160px; overflow:auto; }
progress { margin-top:14px; width:100%; }
.version-link { justify-content:center; }
.tool-done { font-weight:600; color:var(--accent); }
</style>

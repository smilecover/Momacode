<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, Check, Download, RefreshCw, X } from '@lucide/vue'
import { available, cancelDownload, checkUpdates, currentVersion, download, install, installing, openRelease, toggleChecks, update } from '../updates'

defineEmits<{ dismiss: [] }>()
const release = computed(() => update.data.release)
const checking = computed(() => update.state === 'checking')
const percent = computed(() => Math.min(100, Math.floor(100 * update.received / (update.total || 1))))
const status = computed(() => {
  if (checking.value) return '正在检查 GitHub 正式版…'
  if (update.state === 'downloading') return update.cancelling ? '正在取消下载…' : '正在下载更新 · ' + percent.value + '%'
  if (update.state === 'verifying') return download.value.apk ? '正在核对版本和 APK 签名…' : '正在校验签名并安装…'
  if (update.state === 'downloaded') return '安装包已就绪 · v' + release.value?.version
  if (available.value) return '发现新版本 v' + release.value?.version
  if (update.state === 'error') return '检查未完成'
  return release.value ? '已是最新版本' : '查看最新正式版'
})
</script>

<template>
  <section class="update-pane">
    <div class="update-heading">
      <h2>软件更新</h2>
      <button class="icon-button" title="关闭" @click="$emit('dismiss')"><X /></button>
    </div>
    <div class="update-info">
      <img src="/momacode.png" alt="">
      <div>
        <strong role="status">{{ status }}</strong>
        <p>Momacode · 当前版本 v{{ currentVersion }}</p>
      </div>
    </div>
    <p v-if="update.state === 'error'" class="update-error" role="alert">{{ update.message }}</p>
    <template v-if="installing">
      <progress :value="update.state === 'verifying' ? 100 : percent" max="100" aria-label="下载进度"></progress>
      <template v-if="download.apk">
        <p>{{ (update.received / 1048576).toFixed(1) }} / {{ (update.total / 1048576).toFixed(1) }} MB · 可关闭面板继续学习。</p>
        <button v-if="update.state === 'downloading'" class="secondary" :disabled="update.cancelling" @click="cancelDownload">取消下载</button>
      </template>
      <p v-else>可关闭面板继续学习，安装时应用将重新启动。</p>
    </template>
    <template v-else>
      <div v-if="available && download.file" class="update-target">
        <p>{{ download.file }} · {{ (download.size / 1048576).toFixed(1) }} MB</p>
        <p v-if="download.signed">安装前会校验版本和签名。安装时应用将重新启动，请先保存练习。</p>
        <p v-else-if="download.apk">{{ update.state === 'downloaded' ? update.message : '在应用内下载并校验 APK，再由你确认安装。首次更新可能需要允许本应用安装软件。' }}</p>
        <p v-else>将打开 GitHub 下载安装包。下载完成后请通过系统安装。</p>
        <button class="primary" :disabled="checking" @click="download.signed || download.apk ? install() : openRelease(download.file)">
          <Download />{{ update.state === 'downloaded' ? '继续安装' : download.signed || download.apk ? '下载并安装' : '下载安装包' }}
        </button>
      </div>
      <button v-else-if="available" class="primary" @click="openRelease()">查看新版下载选项<ArrowUpRight /></button>
      <div class="update-actions">
        <button class="secondary" :disabled="checking" @click="checkUpdates()">
          <RefreshCw :class="{ rotating: checking }" />{{ checking ? '正在检查' : '检查更新' }}
        </button>
        <button class="release-link" @click="openRelease()">GitHub 发布页<ArrowUpRight /></button>
      </div>
    </template>
    <div class="automatic">
      <div>
        <strong>自动检查更新</strong>
        <p>{{ release ? '上次检查 ' + new Date(release.checked).toLocaleString('zh-CN', { hour12: false }) : '仅检查版本，下载前会征求确认。' }}</p>
      </div>
      <button role="switch" aria-label="自动检查更新" :aria-checked="update.data.auto" @click="toggleChecks"><Check v-if="update.data.auto" /></button>
    </div>
  </section>
</template>

<style>
.overlay:has(.update-pane) { width: min(460px, 92%); }
.update-pane { padding: clamp(17px,4.8vw,26px); }
.update-heading, .update-info, .update-actions, .automatic, .version-link, .release-link { display: flex; align-items: center; }
.update-heading, .update-actions, .automatic { justify-content: space-between; }
.update-info { background: linear-gradient(120deg,var(--tint),var(--soft)); border-radius: 16px; gap: 14px; padding: 20px 14px; margin: 18px 0; font-size: 17px; }
.update-info img { width: 48px; }
.update-pane p { font-size: 13px; line-height: 1.65; color: var(--text); margin-top: 5px; overflow-wrap: anywhere; }
.update-pane .update-error { color: var(--ink); border-left: 3px solid #f19051; padding-left: 10px; margin-bottom: 13px; }
.update-pane .primary { width: 100%; margin-top: 15px; }
.update-actions { margin-top: 18px; }
.automatic { font-size: 14px; border-top: 1px solid var(--line); padding-top: 18px; margin-top: 18px; }
.automatic button { position: relative; width: 44px; height: 26px; flex-shrink: 0; border-radius: 20px; background: var(--sub); color: white; }
.automatic button::after { content: ''; position: absolute; top: 4px; left: 4px; width: 18px; height: 18px; border-radius: 50%; background: white; transition: transform .2s; }
.automatic button[aria-checked=true] { background: var(--fill); }
.automatic button[aria-checked=true]::after { transform: translateX(18px); }
.automatic button svg { position: absolute; left: 5px; top: 3px; width: 15px; }
.version-link, .release-link { gap: 5px; font-size: 14px; color: var(--accent); }
.version-link { width: 100%; margin-top: 15px; padding: 10px; background: var(--soft); border-radius: 11px; }
.version-link span { margin-left: auto; font-size: 13px; }
.release-link svg, .update-shortcut svg { width: 17px; }
.notified { position: relative; }
.bar-tools .profile.notified { overflow: visible; }
.notified::after { content: ''; position: absolute; right: 0; top: 1px; width: 8px; height: 8px; background: #ff7546; border-radius: 50%; box-shadow: 0 0 0 2px var(--paper); }
@media (min-width: 851px) { .window-frame .profile.notified::after { display: none; } }
@media (max-width: 850px) { .update-shortcut { display: none; } }
@media (prefers-reduced-motion: no-preference) {
  .rotating { animation: checking .95s linear infinite; }
}
@keyframes checking { to { transform: rotate(360deg); } }
</style>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { getCurrentWindow } from '@tauri-apps/api/window'

const appWindow = getCurrentWindow()
const maximized = ref(false)
let frame = 0

// OS shortcuts, title-bar double-clicks and dragging out of maximized mode
// can all change the native state without a click on the restore button.
function syncMaximized() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(async () => {
    maximized.value = await appWindow.isMaximized()
  })
}

onMounted(() => {
  syncMaximized()
  window.addEventListener('resize', syncMaximized)
})
onUnmounted(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', syncMaximized)
})
</script>

<template>
  <div class="window-controls" role="group" aria-label="窗口控制" data-tauri-drag-region="false">
    <button type="button" title="最小化" aria-label="最小化" @click="appWindow.minimize()">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6.5h10" /></svg>
    </button>
    <button type="button" :title="maximized ? '还原' : '最大化'" :aria-label="maximized ? '还原' : '最大化'"
      @click="appWindow.toggleMaximize()">
      <svg v-if="maximized" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M3.5 3.5v-2h7v7h-2" /><rect x="1.5" y="3.5" width="7" height="7" rx="0.7" />
      </svg>
      <svg v-else viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1.5" width="9" height="9" rx="1" /></svg>
    </button>
    <button type="button" class="window-close" title="关闭" aria-label="关闭窗口" @click="appWindow.close()">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="m1.5 1.5 9 9m-9 0 9-9" /></svg>
    </button>
  </div>
</template>

<style scoped>
.window-controls {
  align-self: stretch;
  display: flex;
  align-items: flex-start;
  margin-left: 14px;
}
.window-controls::before {
  content: '';
  height: 17px;
  width: 1px;
  margin-right: 5px;
  background: var(--frame-line);
  align-self: center;
}
button {
  display: grid;
  place-items: center;
  width: 46px;
  height: 100%;
  color: var(--text);
  cursor: default;
  transition: color .12s, background .12s;
}
button:focus-visible { outline-offset: -4px; }
button:hover { color: var(--ink); background: color-mix(in srgb, var(--ink) 7%, transparent); }
button:active { background: color-mix(in srgb, var(--ink) 12%, transparent); }
.window-close:hover { color: white; background: #cf3243; }
.window-close:active { color: white; background: #ad1d30; }
svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.1; }
@media (prefers-reduced-motion: reduce) {
  button { transition: none; }
}
</style>

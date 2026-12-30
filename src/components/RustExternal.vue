<script setup lang="ts">
import { invoke, isTauri } from '@tauri-apps/api/core'
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
const { url } = defineProps<{url:string}>()
const failed = ref(false)
function open(event: MouseEvent) {
  if (!isTauri()) return
  event.preventDefault()
  void invoke('open_rust_reference',{url}).catch(()=>failed.value=true)
}
</script>

<template>
  <a class="rust-external" :href="url" target="_blank" rel="noopener noreferrer" @click="open"><slot /><ArrowUpRight /></a>
  <small v-if="failed" role="alert">无法打开浏览器，请复制链接。</small>
</template>

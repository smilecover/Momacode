<script setup lang="ts">
import { ref } from 'vue'
import { BookOpenText, ChevronRight } from '@lucide/vue'
import { link } from '../study'
import { inExample, entryLink } from '../handbook'
import type { Language } from '../handbook/entry'

const { lang, code } = defineProps<{ lang: Language, code: string }>()
const entries = inExample(lang, code)
const expanded = ref(false)
</script>

<template>
  <section class="lesson-tags">
    <a :href="link('tags')"><BookOpenText />本课标签<span>查手册<ChevronRight /></span></a>
    <div>
      <a v-for="item in entries.slice(0, expanded ? undefined : 5)" :key="item.id"
        :href="entryLink(item)" :title="item.title">{{ item.label }}</a>
      <button v-if="entries.length > 5" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? '收起' : '+' + (entries.length - 5) }}
      </button>
    </div>
  </section>
</template>

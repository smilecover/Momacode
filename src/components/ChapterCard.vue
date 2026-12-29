<script setup lang="ts">
import { ArrowRight, BookOpen, CheckCheck, Clock3 } from '@lucide/vue'
import { computed } from 'vue'
import { chapters, pad } from '../course'
import { isDone, link } from '../study'

const props = defineProps<{ item: typeof chapters[number] }>()
const done = computed(() => props.item.lessons.filter(isDone).length)
</script>

<template>
  <a class="chapter-card" :class="'tone-' + item.number" :href="link('catalog/' + item.number)">
    <div class="art-zone">
      <div class="art" aria-hidden="true"></div>
      <div class="chapter-tag">CHAPTER {{ pad(item.number) }}</div>
      <h3>{{ item.title }}</h3>
      <p>{{ item.summary }}</p>
    </div>
    <div class="chapter-meta">
      <span><BookOpen />{{ item.lessons.length }} 课时</span>
      <span><Clock3 />{{ item.minutes }} 分钟</span>
      <span v-if="done === item.lessons.length" class="done"><CheckCheck />已完成</span>
      <span v-else-if="done" class="done">已学 {{ done }}/{{ item.lessons.length }}</span>
      <ArrowRight class="open-arrow" />
    </div>
  </a>
</template>

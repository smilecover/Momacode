<script setup lang="ts">
import { Bookmark, CircleCheck, CirclePlay, Clock3 } from '@lucide/vue'
import { isDone, isSaved, link, toggleSaved } from '../study'
import type { Lesson } from '../course'

defineProps<{ items: Lesson[], practice?: boolean }>()
defineEmits<{ select: [] }>()
</script>

<template>
  <div class="lesson-list">
    <div v-for="item in items" :key="item.id" class="lesson-row">
      <a :href="link((practice ? 'practice/' : 'lesson/') + item.id)" @click="$emit('select')">
        <CircleCheck v-if="isDone(item)" class="passed" aria-label="已完成" />
        <CirclePlay v-else />
        <span class="lesson-num">{{ item.chapter }}.{{ item.number }}</span>
        <span>{{ item.title }}</span>
        <span class="duration"><Clock3 />{{ item.minutes }} 分钟</span>
      </a>
      <button class="icon-button save" :aria-pressed="isSaved(item)"
        :title="isSaved(item) ? '取消收藏' : '收藏课时'" @click="toggleSaved(item)">
        <Bookmark :fill="isSaved(item) ? 'currentColor' : 'none'" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { BookOpenText, ChevronRight } from '@lucide/vue'
import { declarations, propertyLink, topics } from '../css-handbook'
const props = defineProps<{ code: string }>()
const names = computed(() => declarations(props.code))
const expanded = ref(false)
</script>

<template>
  <section class="lesson-tags">
    <a href="#css/tags"><BookOpenText />本课属性<span>查手册<ChevronRight /></span></a>
    <div>
      <a v-for="name in names.slice(0, expanded ? undefined : 5)" :key="name"
        :href="propertyLink(name)" :title="topics.get(name)?.title">{{ name }}</a>
      <button v-if="names.length > 5" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? '收起' : '+' + (names.length - 5) }}
      </button>
    </div>
  </section>
</template>

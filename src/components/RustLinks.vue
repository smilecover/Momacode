<script setup lang="ts">
import { computed } from 'vue'
import { BookOpenText, ChevronRight } from '@lucide/vue'
import { href, shortcuts } from '../rust-std/catalog'
const props=defineProps<{ code:string }>()
const paths: Record<string,string> = {
  ...shortcuts, 'vec!':'std/macro.vec', 'println!':'std/macro.println', 'format!':'std/macro.format',
  'assert_eq!':'std/macro.assert_eq', str:'std/primitive.str', Box:'std/boxed/struct.Box', Rc:'std/rc/struct.Rc',
  Arc:'std/sync/struct.Arc', Mutex:'std/sync/struct.Mutex', thread:'std/thread/index', File:'std/fs/struct.File',
  Path:'std/path/struct.Path', HashSet:'std/collections/struct.HashSet', Read:'std/io/trait.Read', Write:'std/io/trait.Write',
  fs:'std/fs/index', io:'std/io/index', env:'std/env/index', Duration:'std/time/struct.Duration',
  Clone:'std/clone/trait.Clone', Debug:'std/fmt/trait.Debug', Display:'std/fmt/trait.Display', Future:'std/future/trait.Future',
  Send:'std/marker/trait.Send', Sync:'std/marker/trait.Sync', RefCell:'std/cell/struct.RefCell', Copy:'std/marker/trait.Copy',
}
const links=computed(()=>[...new Set(props.code.match(/\b\w+!?/g))].filter(k=>Object.prototype.hasOwnProperty.call(paths,k)).slice(0,8))
</script>
<template>
  <section class="lesson-tags">
    <a href="#rust/tags"><BookOpenText />本课标准库<span>查版本与示例<ChevronRight /></span></a>
    <div v-if="links.length"><a v-for="k in links" :key="k" :href="href(paths[k])">{{ k }}</a></div>
  </section>
</template>

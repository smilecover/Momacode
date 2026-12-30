<script setup lang="ts">
import { defineAsyncComponent, nextTick, ref } from 'vue'
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, CircleCheck, Lightbulb, List, SquareTerminal, X } from '@lucide/vue'
import { pad, type Lesson } from '../course'
import { chapters, course, isDone, isSaved, lessons, link, markDone, percent, settings, study, toggleSaved } from '../study'
import LessonList from './LessonList.vue'
import Playground from './Playground.vue'
import './classroom.css'

const { lesson, practice } = defineProps<{ lesson: Lesson, practice: boolean }>()
const TagLinks = defineAsyncComponent(() => import('./TagLinks.vue'))
const PropertyLinks = defineAsyncComponent(() => import('./PropertyLinks.vue'))
const RustLinks = defineAsyncComponent(() => import('./RustLinks.vue'))
const language = settings.course
const guide = lesson.html ?? lesson.css ?? lesson.script ?? lesson.rust ?? lesson.native ?? lesson.qt ?? lesson.tauri ?? lesson.mobile
const explore = lesson.mobile?.explore ?? lesson.tauri?.explore ?? lesson.qt?.explore ?? lesson.native?.explore ?? lesson.rust?.explore ?? lesson.script?.explore
const matchLabel = lesson.qt || lesson.tauri || lesson.mobile ? '关键行已匹配' : lesson.rust || lesson.native ? '测试已通过' : lesson.script ? '检查已通过' : lesson.css ? '样式已匹配' : '结构已匹配'
const chapter = chapters.value[lesson.chapter - 1]
const position = lessons.value.indexOf(lesson)
const previous = lessons.value[position - 1]
const next = lessons.value[position + 1]
const target = link(practice ? 'practice/' : 'lesson/')
const answer = ref<number | null>(null)
const feedback = ref<HTMLElement>()
const chooser = ref<HTMLDialogElement>()
const finished = ref<HTMLDialogElement>()
const showList = ref(false)
const celebrating = ref(false)
const reference = ref<HTMLDialogElement>()
const reading = ref<HTMLElement>()
const sectionIndex = ref(0)
const matches = ref(false)
study.value.last = lesson.id
const codeTokens = lesson.css ? /(<[^<>]+>|#[0-9a-f]{6}\b|[.#:]?[a-zA-Z-][\w.-]*(?:\([^()]*\))?|\d+(?:\.\d+)?(?:px|rem|em|vw|fr|ms|s|%)?)/g : /(<[^<>]+>|[a-zA-Z][\w.-]*(?:="[^"]*")?)/g

function jump(index: number) {
  const article = reading.value
  if (!article) return
  sectionIndex.value = index
  const target = article.querySelector(['.lesson-intro', '.assignment', '.quiz'][index])
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  if (index === 0 && article.scrollHeight > article.clientHeight) article.scrollTo({ top: 0, behavior })
  else target?.scrollIntoView({ block: 'start', behavior })
}

function trackReading() {
  const article = reading.value
  if (!article || article.scrollHeight <= article.clientHeight) return
  const top = article.getBoundingClientRect().top + 85
  const atEnd = article.scrollHeight - article.clientHeight - article.scrollTop < 3
  if (atEnd || article.querySelector('.quiz')!.getBoundingClientRect().top < top) sectionIndex.value = 2
  else sectionIndex.value = article.querySelector('.assignment')!.getBoundingClientRect().top < top ? 1 : 0
}

async function switchLesson() {
  showList.value = true
  await nextTick()
  chooser.value?.showModal()
}

async function choose(i: number) {
  answer.value = i
  if (i === lesson.answer && !isDone(lesson)) {
    markDone(lesson)
    if (percent.value === 100) {
      celebrating.value = true
      await nextTick()
      finished.value?.showModal()
      return
    }
  }
  await nextTick()
  feedback.value?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <section class="classroom" :class="{ practice }">
    <div class="class-nav">
      <a class="back-link" :href="link('catalog/' + lesson.chapter)"><List />课程目录</a>
      <a v-if="practice && ['html','vue3','css','rust'].includes(language)" class="practice-tags" :href="link('tags')">{{ language === 'rust' ? '标准库' : language === 'css' ? '属性手册' : '标签手册' }}</a>
      <span class="slash">/</span>
      <button class="chooser" @click="switchLesson">
        {{ practice ? lesson.title : '第 ' + pad(lesson.chapter) + ' 章 · ' + chapter.title }}<ChevronDown />
      </button>
      <button class="icon-button save" :title="isSaved(lesson) ? '取消收藏' : '收藏课时'"
        :aria-pressed="isSaved(lesson)" @click="toggleSaved(lesson)">
        <Bookmark :fill="isSaved(lesson) ? 'currentColor' : 'none'" />
      </button>
      <a class="secondary switch-mode" :href="link((practice ? 'lesson/' : 'practice/') + lesson.id)">
        <ArrowLeft v-if="practice" /><SquareTerminal v-else />{{ practice ? '返回讲解' : '专注练习' }}
      </a>
    </div>
    <div v-if="practice" class="exercise panel">
      <Lightbulb /><strong>动手试试</strong><span>{{ lesson.task }}</span>
      <button v-if="guide" class="reference-link" @click="reference?.showModal()">参考答案</button>
    </div>
    <div class="workspace">
      <article v-if="!practice" ref="reading" class="panel reading" @scroll.passive="trackReading">
        <div v-if="guide" class="jump-links" :style="{ '--section': sectionIndex }">
          <button v-for="(label, i) in ['知识讲解', '动手练习', '随堂自测']" :key="label"
            :aria-current="sectionIndex === i ? 'location' : undefined" @click="jump(i)">{{ label }}</button>
        </div>
        <div class="lesson-intro">
          <span><b v-if="lesson.mobile">{{ lesson.mobile.kind === 'dart' ? 'Dart 3' : 'Flutter' }}</b><b v-else-if="lesson.tauri">Tauri 2</b><b v-else-if="lesson.qt">Qt 6.8</b><b v-else-if="lesson.native">{{ lesson.native.lang === 'c' ? 'C17' : 'C++20' }}</b><b v-else-if="lesson.rust">Rust 2024</b><b v-else-if="lesson.script">{{ lesson.script.lang === 'ts' ? 'TypeScript' : 'JavaScript' }}</b>课时 {{ lesson.chapter }}.{{ lesson.number }} · {{ lesson.minutes }} 分钟</span>
          <span v-if="isDone(lesson)" class="passed"><CircleCheck />已完成</span>
        </div>
        <h1>{{ lesson.title }}</h1>
        <template v-if="guide">
          <p v-for="paragraph in [lesson.explanation, guide.detail]" :key="paragraph" class="explain">
            <template v-for="(part, i) in paragraph.split(codeTokens)" :key="i">
              <code v-if="i % 2">{{ part }}</code><template v-else>{{ part }}</template>
            </template>
          </p>
          <p class="pitfall"><strong>易错点</strong>{{ guide.pitfall }}</p>
        </template>
        <p v-else class="explain">{{ lesson.explanation }}</p>
        <TagLinks v-if="language === 'html' || language === 'vue3'" :lang="language" :code="lesson.code" />
        <PropertyLinks v-if="lesson.css" :code="lesson.code + '\n' + lesson.css.solution" />
        <RustLinks v-if="lesson.rust" :code="lesson.code + '\n' + lesson.rust.solution" />
        <div class="assignment">
          <strong><img src="/momacode.png" alt="小墨">动手试试</strong>
          <p>{{ lesson.task }}</p>
          <div v-if="guide" class="check-task">
            <span>{{ matches ? '✓ ' + matchLabel : '在编辑器修改代码' }}</span>
            <button class="reference-link" @click="reference?.showModal()">参考答案</button>
          </div>
        </div>
        <details v-if="explore" class="explore">
          <summary>深入实验</summary>
          <p>{{ explore }}</p>
        </details>
        <div class="quiz">
          <h3><Lightbulb />随堂自测</h3>
          <p>{{ lesson.question }}</p>
          <button v-for="(option, i) in lesson.options" :key="option"
            :class="{ right: i === answer && i === lesson.answer, wrong: i === answer && i !== lesson.answer }"
            @click="choose(i)">
            <span>{{ 'ABC'[i] }}</span>{{ option }}
            <Check v-if="i === answer && i === lesson.answer" /><X v-else-if="i === answer" />
          </button>
          <p v-if="answer !== null" :key="answer" ref="feedback" class="feedback" :class="{ correct: answer === lesson.answer }" role="status">
            <b>{{ answer === lesson.answer ? '答对了！' : '再想一想。' }}</b>{{ lesson.reason }}
          </p>
          <small v-else>答对即可完成本课时。</small>
        </div>
      </article>
      <Playground :lesson="lesson" @check="matches = $event" />
    </div>
    <div class="lesson-foot">
      <a v-if="previous" class="secondary" :href="target + previous.id"><ArrowLeft />上一节</a>
      <span>{{ position + 1 }} / {{ lessons.length }}</span>
      <a v-if="next" class="primary" :href="target + next.id">下一节<ArrowRight /></a>
      <a v-else class="primary" :href="link('home')">回到首页<ArrowRight /></a>
    </div>
  </section>
  <dialog v-if="guide" ref="reference" class="overlay solution" aria-label="参考答案" @click.self="reference?.close()">
    <div>
      <div class="find"><h2>参考答案</h2><button title="关闭" class="icon-button" @click="reference?.close()"><X /></button></div>
      <p>{{ lesson.task }}</p>
      <pre><code>{{ guide.solution }}</code></pre>
    </div>
  </dialog>
  <dialog ref="chooser" class="overlay" aria-label="切换课时" @close="showList = false" @click.self="chooser?.close()">
    <div v-if="showList">
      <div class="find"><h2>切换课时</h2><button class="icon-button" title="关闭" @click="chooser?.close()"><X /></button></div>
      <div class="results">
        <section v-for="c in chapters" :key="c.number">
          <h3 class="group-label">{{ pad(c.number) }} · {{ c.title }}</h3>
          <LessonList :items="c.lessons" :practice="practice" @select="chooser?.close()" />
        </section>
      </div>
    </div>
  </dialog>
  <dialog ref="finished" class="overlay" aria-label="课程完成" @close="celebrating = false">
    <div v-if="celebrating" class="finish">
      <img src="../assets/brand/moma.png" alt="小墨">
      <div>
        <strong><CircleCheck />{{ lessons.length }} / {{ lessons.length }} 课时</strong>
        <h2>{{ course.title }} 课程完成！</h2>
        <p>你已经通过全部自测。{{ course.challenge }}</p>
        <a class="primary" :href="link('practice/' + lessons[lessons.length - 1].id)" @click="finished?.close()">挑战一下<ArrowRight /></a>
        <a :href="link('home')" class="finish-back">回到首页</a>
      </div>
      <button class="icon-button" title="关闭" @click="finished?.close()"><X /></button>
    </div>
  </dialog>
</template>

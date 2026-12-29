import type { Entry, Language } from './entry'
import { structure } from './structure'
import { typography } from './text'
import { multimedia } from './media'
import { tables } from './tables'
import { forms } from './forms'
import { inputs } from './inputs'
import { interactive } from './interactive'
import { components } from './vue-components'
import { directives } from './vue-directives'
import { htmlPatterns, vuePatterns } from './patterns'

export const collections = {
  html: [...structure, ...typography, ...multimedia, ...tables, ...forms, ...inputs, ...interactive, ...htmlPatterns],
  vue3: [...components, ...directives, ...vuePatterns],
}
const entries = [...collections.html, ...collections.vue3]
const index = new Map(entries.map(e => [e.id, e]))
export const entryLink = (e: Entry) => (e.lang === 'html' ? '#html/tags/' : '#tags/') + e.id
const plain = (s: string) => s.trim().toLowerCase().replace(/^<\/?|\/?>$/g, '')
const aliases: Record<string, string[]> = {
  'v-v-bind': [':', ':href', ':src'], 'v-v-slot': ['#', '#default'], 'v-v-on': ['@', '@click'],
  'v-bind-class': ['v-bind:class'], 'v-bind-style': ['v-bind:style'], 'v-v-on-modifiers': ['.stop', '.prevent'],
  'v-v-model': ['v-model.trim', 'v-model.lazy', 'v-model.number'],
  'h-global': ['class', 'id', 'lang'], 'h-legacy': ['font', 'center', 'marquee'],
  'h-aria': ['aria-label', 'aria-describedby', 'aria-labelledby'], 'h-data-attributes': ['dataset'],
  'v-routerlink': ['router-link'], 'v-routerview': ['router-view'],
}
const searchable = new Map(entries.map(e => [e, [e.title, e.category, e.purpose, ...e.rules, e.trap, e.code].join(' ').toLowerCase()]))
export function searchEntries(list: Entry[], query: string) {
  const term = plain(query)
  if (!term) return list
  const results: Entry[][] = [[], [], [], []]
  for (const entry of list) {
    const label = plain(entry.label)
    const rank = label === term || aliases[entry.id]?.includes(term) ? 0 :
      label.startsWith(term) || entry.id.substring(2) === term ? 1 :
      label.includes(term) || entry.title.toLowerCase().includes(term) ? 2 :
      searchable.get(entry)!.includes(term) ? 3 : -1
    if (rank >= 0) results[rank].push(entry)
  }
  return results.flat()
}
export function searchBoth(course: string, query: string) {
  return searchEntries(course === 'html' ? entries : [...collections.vue3, ...collections.html], query)
}

// Prefer Vue features to the surrounding SFC boilerplate when linking a lesson.
export function inExample(lang: Language, code: string) {
  const ids = new Set<string>()
  if (lang === 'vue3') {
    for (const [, token] of code.matchAll(/\s(v-[a-z-]+|@[\w-]+|:[\w-]+|#[\w-]+|ref|key)(?=[\s.=>:])/g)) {
      const id = token === ':class' || token === ':style' ? 'bind-' + token.slice(1) :
        token === ':key' || token === ':is' ? token.slice(1) :
        ({ '@': 'v-on', ':': 'v-bind', '#': 'v-slot' } as Record<string, string>)[token[0]] || token
      ids.add('v-' + id)
    }
    if (code.includes('{{')) ids.add('v-interpolation')
    if (code.includes('<script setup')) ids.add('v-script-setup')
  }
  for (const [, tag, attrs] of code.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)) {
    const name = tag.toLowerCase()
    if (name === 'input') {
      const type = /type=["']([\w-]+)["']/.exec(attrs)?.[1]
      if (type) ids.add('h-input-' + type)
    }
    if (lang === 'vue3' && name === 'script' && attrs.includes('setup')) continue
    if (lang === 'vue3' && index.has('v-' + name)) ids.add('v-' + name)
    else if (lang === 'vue3' && /^[A-Z]/.test(tag)) ids.add('v-bookcard')
    else ids.add('h-' + name)
  }
  return Array.from(ids, key => index.get(key)).filter((e): e is Entry => !!e)
}

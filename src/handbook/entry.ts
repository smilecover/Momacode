export type Language = 'html' | 'vue3'

export interface Entry {
  id: string
  lang: Language
  category: string
  label: string
  title: string
  purpose: string
  rules: string[]
  code: string
  trap: string
  challenge: string
  note?: string
}

function format(name: string) {
  if (name.startsWith('input ')) return '<input type="' + name.slice(6) + '">'
  if (name === 'global') return 'id · class · data-*'
  if (name === 'legacy') return '旧标签'
  if (name === 'popover' || name === 'tabindex') return name
  if (name === 'aria') return 'aria-*'
  if (name === 'data-attributes') return 'data-*'
  if (name === 'interpolation') return '{{ 表达式 }}'
  if (name === 'template group') return '<template v-if>'
  if (name === 'v-on modifiers') return '@click.once'
  if (name === 'v-bind object') return 'v-bind="对象"'
  if (name.startsWith('v-model ')) return name.slice(8) + ' · v-model'
  if (name.startsWith('v-') || ['ref', 'key', 'is', ':class', ':style'].includes(name)) return name
  return '<' + name + '>'
}

export function group(lang: Language, category: string) {
  return (name: string, title: string, purpose: string, rules: string, code: string,
    trap: string, challenge: string, note?: string): Entry => ({
    id: (lang === 'html' ? 'h-' : 'v-') + name.toLowerCase().replace(/^!/, '').replace(/^:/, 'bind-').replace(/ /g, '-'),
    lang, category, label: format(name),
    title, purpose, rules: rules.split('｜'), code, trap, challenge, note,
  })
}

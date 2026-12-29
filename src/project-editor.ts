import { Decoration, EditorView, MatchDecorator, ViewPlugin, type ViewUpdate } from '@codemirror/view'
import { cpp } from '@codemirror/lang-cpp'
import { rust } from '@codemirror/lang-rust'
import { javascript } from '@codemirror/lang-javascript'
import { vue } from '@codemirror/lang-vue'
import type { ProjectTask } from './course'

function markup(qml: boolean, dart = false) {
  const color = new MatchDecorator({
    regexp: dart
      ? /\/\/.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|@\w+|\b[A-Za-z_]\w*|\b\d+(?:\.\d+)?/g
      : qml
      ? /\/\/.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:import|property|required|signal|function|if|return|true|false)\b|\b[A-Z]\w*|\b[\w.]+(?=\s*:)|\b\d+(?:\.\d+)?/g
      : /#.*|"(?:[^"\\]|\\.)*"|\b[\w_]+(?=\s*\()|\b[A-Z][A-Z_]+\b|\bQt6::\w+|\b\d+(?:\.\d+)?/g,
    decoration: ([word]) => {
      const style = /^[#/]/.test(word) ? 'comment' : /^["']/.test(word) ? 'string' :
        /^\d/.test(word) ? 'number' : /^[A-Z_]/.test(word) ? 'type' :
        dart && /^(@\w+|void|class|abstract|extends|interface|implements|with|sealed|mixin|factory|enum|extension|super|this|as|is|in|case|switch|when|var|late|const|final|static|async|await|yield|sync|for|while|break|continue|else|throw|try|on|catch|finally|int|double|bool|num|null)$/.test(word) ? 'keyword' :
        /^(import|property|required|signal|function|if|return|true|false)$/.test(word) ? 'keyword' : 'name'
      return Decoration.mark({ class: 'project-' + style })
    },
  })
  return ViewPlugin.define(view => ({
    marks: color.createDeco(view),
    update(change: ViewUpdate) {
      this.marks = color.updateDeco(change, this.marks)
    },
  }), { decorations: plugin => plugin.marks })
}

function language(file: string) {
  if (file.endsWith('.dart')) return markup(false, true)
  if (file.endsWith('.yaml')) return markup(false)
  if (file.endsWith('.rs')) return rust()
  if (file.endsWith('.ts')) return javascript({ typescript: true })
  if (file.endsWith('.vue')) return vue()
  if (file.endsWith('.json')) return javascript()
  if (file.endsWith('.qml')) return markup(true)
  if (file.endsWith('.toml') || file === 'CMakeLists.txt') return markup(false)
  return cpp()
}

export function projectEditor(task: ProjectTask) {
  return [
    language(task.file),
    EditorView.decorations.of(({ state }) => {
      const marks = (task.lines ?? [task.line])
        .filter(n => n <= state.doc.lines)
        .map(n => Decoration.line({ class: 'project-target' }).range(state.doc.line(n).from))
      return Decoration.set(marks)
    }),
    EditorView.theme({
      '.cm-line.project-target': { backgroundColor: '#12423f', boxShadow: 'inset 3px 0 #49d9ac' },
      '.project-comment': { color: '#93a3b7' },
      '.project-string': { color: '#a4d786' },
      '.project-number': { color: '#f4a96c' },
      '.project-keyword': { color: '#cd90e3' },
      '.project-type': { color: '#f5cc82' },
      '.project-name': { color: '#7bbffa' },
    }),
  ]
}

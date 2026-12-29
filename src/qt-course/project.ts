import type { Lesson } from '../course.ts'

type Files = Record<string, string>
const entry = (widgets: boolean, body: string) => {
  const app = widgets ? 'QApplication' : 'QCoreApplication'
  const lines = body.split('\n').map(line => line ? '    ' + line : '')
  return `int main(int argc, char **argv) {
    ${app} app(argc, argv);
${lines.join('\n')}${widgets ? '\n    return app.exec();' : ''}
}`
}

export function project(modules: string, files: Files, extra = ''): Files {
  const targets = modules.split(' ').map(m => 'Qt6::' + m).join(' ')
  const sources = Object.keys(files).filter(f => /\.(cpp|ui|qrc|h)$/.test(f))
  return {
    'CMakeLists.txt': `cmake_minimum_required(VERSION 3.21)
project(StudioLab LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
find_package(Qt6 6.8 REQUIRED COMPONENTS ${modules})
qt_standard_project_setup(REQUIRES 6.8)
set(CMAKE_AUTORCC ON)
qt_add_executable(lab ${sources.join(' ')})
target_link_libraries(lab PRIVATE ${targets})
if(MSVC)
    target_compile_options(lab PRIVATE /utf-8)
endif()${extra ? '\n' + extra : ''}`,
    ...files,
  }
}

export function cpp(modules: string, body: string, declarations = '', files: Files = {}) {
  const headers = modules.split(' ').map(m => '#include <Qt' + m + '>').join('\n')
  const main = entry(modules.includes('Widgets'), body)
  return project(modules, {
    'main.cpp': [headers, declarations, main, declarations.includes('Q_OBJECT') ? '#include "main.moc"' : '']
      .filter(Boolean).join('\n\n'),
    ...files,
  })
}

export const widget = (body: string, declarations = '', files: Files = {}) => cpp('Widgets', body, declarations, files)
export const core = (body: string, declarations = '') => cpp('Core', body, declarations)

export function quick(qml: string, files: Files = {}) {
  const components = Object.keys(files).filter(f => f.endsWith('.qml'))
  return project('Quick QuickControls2', {
    'main.cpp': `#include <QGuiApplication>
#include <QQmlApplicationEngine>

int main(int argc, char **argv) {
    QGuiApplication app(argc, argv);
    QQmlApplicationEngine engine;
    engine.loadFromModule("Studio", "Main");
    if (engine.rootObjects().isEmpty()) return 1;
    return app.exec();
}`,
    'Main.qml': qml,
    ...files,
  }, `target_include_directories(lab PRIVATE .)
qt_add_qml_module(lab
    URI Studio
    VERSION 1.0
    QML_FILES ${['Main.qml', ...components].join(' ')}
)`)
}

// Each exercise changes a single marked line in one file of a complete project.
export function lab(
  title: string, minutes: number, explanation: string, detail: string, pitfall: string,
  files: Files, task: string, outcome: string, explore: string,
  question: string, options: [string, string, string], answer: number, reason: string,
): Omit<Lesson, 'id' | 'number' | 'chapter'> {
  const [file, source] = Object.entries(files).find(([, text]) => text.includes('«'))!
  const mark = /«([^\n»]*)⇒([^\n»]*)»/
  const line = source.slice(0, source.indexOf('«')).split('\n').length
  const code = source.replace(mark, '$1')
  const solution = source.replace(mark, '$2')
  const companions = { ...files }
  delete companions[file]
  return {
    title, minutes, explanation, task, code, question, options, answer, reason,
    qt: { file, files: companions, detail, pitfall, explore, outcome, solution, line },
  }
}

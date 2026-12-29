import { compileScript, parse } from 'vue/compiler-sfc'
import vueRuntime from 'vue/dist/vue.esm-browser.prod.js?raw'

const previewStyles = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px; color: #23344d; font: 15px/1.7 "Segoe UI","Microsoft YaHei",sans-serif; }
  #app { text-align: center; }
  p, h2 { margin: 5px 0 10px; }
  button, input { border-radius: 9px; padding: 8px 15px; font: inherit; margin: 4px; max-width: 100%; }
  button { cursor: pointer; color: white; background: #00a27e; border: 0; font-weight: 600; }
  button:hover { filter: brightness(.92); }
  input { border: 1px solid #c8d4de; color: inherit; background: transparent; accent-color: #00aa84; }
  input:focus { outline: 2px solid #00b487; }
  small { color: #698298; }
  #error { font: 14px/1.6 monospace; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; color: #ca3e54; }
  html.dark { background: #162233; color-scheme: dark; }
  .dark body { color: #e8f1fe; }
  .dark input { border-color: #506784; }
  .dark small { color: #b4c7da; }
  .dark #error { color: #ff95a9; }
`

// The preview is an opaque-origin iframe. Only its own small per-lesson store is persisted.
function jsString(value: string) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

const runtime = jsString(vueRuntime)

export function renderPreview(source: string, saved: string, dark: boolean) {
  const { descriptor, errors } = parse(source, { filename: 'App.vue' })
  if (errors.length) throw errors[0]
  if (!descriptor.template || !descriptor.scriptSetup) {
    throw new Error('请保留 <script setup> 和 <template> 两个区块。')
  }
  const component = compileScript(descriptor, { id: 'momacode', inlineTemplate: true, genDefaultAs: '__Component' })
  const css = descriptor.styles.map(style => style.content).join('\n')
  const program = component.content + `
    import { createApp as __createApp, nextTick as __nextTick } from 'vue'
    const __app = __createApp(__Component)
    __app.config.errorHandler = window.showError
    __app.mount('#app')
    // Offscreen previews may not receive animation frames on phones.
    __nextTick(() => {
      parent.postMessage({type: 'vue-ready'}, '*')
    })
  `
  return `<!doctype html><html lang="zh-CN" class="${dark ? 'dark' : ''}"><head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'; base-uri 'none'">
    <style>${previewStyles}</style>
    </head><body><div id="app"></div><div id="error" role="alert"></div>
    <script>
    window.showError = function(err) {
      document.getElementById('error').textContent = err?.message || String(err);
      parent.postMessage({type: 'vue-error'}, '*');
    };
    window.addEventListener('error', event => showError(event.error || event.message));
    window.addEventListener('unhandledrejection', event => showError(event.reason));
    window.addEventListener('message', event => {
      if (event.source === parent && event.data?.type === 'theme') {
        document.documentElement.classList.toggle('dark', event.data.dark);
      }
    });

    const store = new Map(JSON.parse(${jsString(saved)}));
    function persist() {
      const data = JSON.stringify(Array.from(store));
      if (data.length > 64000) throw new Error('练习缓存已满');
      parent.postMessage({type: 'exercise-storage', data}, '*');
    }
    Object.defineProperty(window, 'localStorage', { value: {
      getItem(key) { return store.get(String(key)) ?? null },
      setItem(key, value) { store.set(String(key), String(value)); persist() },
      removeItem(key) { store.delete(String(key)); persist() },
      clear() { store.clear(); persist() },
      key(i) { return Array.from(store.keys())[i] ?? null },
      get length() { return store.size }
    }});

    const style = document.createElement('style');
    style.textContent = ${jsString(css)};
    document.head.append(style);

    function moduleURL(content) {
      return URL.createObjectURL(new Blob([content], { type: 'text/javascript' }));
    }
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({imports: {vue: moduleURL(${runtime})}});
    document.head.append(map);
    const script = document.createElement('script');
    script.type = 'module';
    script.src = moduleURL(${jsString(program)});
    script.onerror = () => showError('模块无法加载。请检查语法，仅支持从 vue 导入。');
    document.body.append(script);
    </script></body></html>`
}

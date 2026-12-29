import avatar from '../src-tauri/icons/128x128.png?inline'
import type { Lesson } from './course'

function landscape(night: boolean) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">
    <defs><linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="${night ? '#343476' : '#ffa772'}"/>
      <stop offset="1" stop-color="${night ? '#a699ee' : '#fff1bd'}"/>
    </linearGradient></defs>
    <path fill="url(#sky)" d="M0 0H240V120H0Z"/>
    <circle fill="#fff6d9" cx="140" cy="${night ? 32 : 64}" r="18"/>
    <path fill="#375683" d="M0 36L63 66L85 58L140 80L224 45L240 50V90H0Z"/>
    <path fill="${night ? '#274394' : '#329bb8'}" d="M0 76H240V120H0Z"/>
    <path stroke="#ffffff90" stroke-width="3" d="M122 83h36m-22 7h16m-27 8h24m-10 11h15"/>
  </svg>`
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}

// A short mono WAV tone makes the audio lesson playable without a network.
function tone() {
  const bytes = new Uint8Array(44 + 4000)
  const view = new DataView(bytes.buffer)
  const literal = (offset: number, text: string) => bytes.set(new TextEncoder().encode(text), offset)
  literal(0, 'RIFF')
  view.setUint32(4, bytes.length - 8, true)
  literal(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 8000, true)
  view.setUint32(28, 8000, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  literal(36, 'data')
  view.setUint32(40, 4000, true)
  for (let i = 0; i < 4000; i++) {
    bytes[i + 44] = 128 + 35 * Math.sin(i * Math.PI / 4000) * Math.sin(i * Math.PI / 10)
  }
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes))
}

const media = { 'moma.png': avatar, 'sun.svg': landscape(false), 'moon.svg': landscape(true), 'tone.wav': tone() }

export function renderHtml(source: string, task: Pick<NonNullable<Lesson['html']>, 'selector' | 'text'>, dark: boolean) {
  const nonce = crypto.randomUUID()
  const check = JSON.stringify([task.selector, task.text]).replace(/</g, '\\u003c')
  const setup = `
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; media-src data:; form-action 'none'; base-uri 'none'">
    <style>
      :root { color: #26354a; font: 15px/1.6 'Segoe UI','Microsoft YaHei',sans-serif; }
      :root[data-theme="dark"] { color-scheme: dark; color: #eff5ff; background: #162233; }
      body { margin: 16px 20px; overflow-wrap: anywhere; }
      h1, h2, h3, p, figure, fieldset { margin: .45em 0; }
      h1 { font-size: 1.6em; } h2 { font-size: 1.25em; }
      a, summary { color: #be4d1c; cursor: pointer; }
      [data-theme="dark"] :is(a,summary) { color: #ffae7e; }
      th, td { border: 1px solid #9aa4af80; padding: .32em .75em; }
      table { border-collapse: collapse; }
      input, button, textarea, select { font: inherit; border-radius: 5px; margin: 4px; padding: 3px 8px; border: 1px solid #8795a6; accent-color: #ce5820; }
      button { cursor: pointer; color: white; background: #c25420; border: none; padding: 5px 14px; }
      audio, video, img, svg, input, select, textarea { max-width: 100%; box-sizing: border-box; }
      output { display: block; margin-block: 10px; padding: 8px 12px; background: #f5943e20; }
      :focus-visible { outline: 2px solid #f57931; outline-offset: 2px; }
    </style>
    <script nonce="${nonce}">
    (() => {
      const root = document.documentElement;
      root.dataset.theme = '${dark ? 'dark' : 'light'}';
      window.addEventListener('message', e => {
        if (e.source === parent && e.data?.type === 'theme') root.dataset.theme = e.data.dark ? 'dark' : 'light';
      });
      document.addEventListener('DOMContentLoaded', () => {
        const [selector, expected] = ${check};
        const compact = value => value.replace(/\\s+/g, '');
        const matches = Array.from(document.querySelectorAll(selector)).some(el =>
          expected == null || compact(el.textContent) === compact(expected));
        parent.postMessage({type: 'html-check', matches, title: document.title}, '*');
        const assets = ${JSON.stringify(media)};
        for (const attr of ['src', 'poster', 'srcset']) {
          for (const el of document.querySelectorAll('[' + attr + ']')) {
            const name = el.getAttribute(attr);
            if (Object.hasOwn(assets, name)) el.setAttribute(attr, assets[name]);
          }
        }
        for (const el of document.querySelectorAll('audio,video')) {
          if (el.querySelector('source[src^="data:"]')) el.load();
        }
      });
      document.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link) return;
        event.preventDefault();
        const href = link.getAttribute('href');
        if (href.startsWith('#')) {
          const target = document.getElementById(href.slice(1));
          target?.scrollIntoView();
          target?.focus({preventScroll: true});
        }
      });
      document.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.target;
        const privateFields = new Set(Array.from(form.elements)
          .filter(field => field.type === 'password').map(field => field.name));
        const fields = Array.from(new FormData(form, event.submitter), ([k,v]) =>
          k + '=' + (privateFields.has(k) ? '••••••' : v));
        let result = form.querySelector('output[data-demo]');
        if (!result) {
          result = document.createElement('output');
          result.dataset.demo = '';
          form.append(result);
        }
        result.textContent = '本地模拟 ' + form.method.toUpperCase() + ' · ' + (fields.join(' & ') || '没有可提交的字段');
        result.scrollIntoView({ block: 'nearest' });
      });
    })();
    </script>`
  // Place the policy before the editable document, including for fragment examples.
  return '<!doctype html>' + setup + source.replace(/^\s*<!doctype\s+html\s*>/i, '')
}

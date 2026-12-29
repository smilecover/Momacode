import { Channel, invoke, isTauri } from '@tauri-apps/api/core'
import { computed, reactive } from 'vue'
import { version } from '../package.json'

export const currentVersion = version
const repo = 'https://github.com/smilecover/Momacode/releases'
const api = 'https://api.github.com/repos/smilecover/Momacode/releases/latest'
const cacheKey = 'momacode:updates:v1'
const interval = 12 * 60 * 60 * 1000
const stable = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/
type Release = { version: string, sizes: Record<string, number>, etag: string, checked: number }
type Cache = { release?: Release, auto: boolean, retryAt?: number }

function readCache(): Cache {
  try {
    const value = JSON.parse(localStorage.getItem(cacheKey) || '{}')
    const release = value.release
    if (release && stable.test(release.version) && release.sizes && typeof release.etag === 'string'
      && Number.isFinite(release.checked)) return value
    return { auto: value.auto !== false, retryAt: value.retryAt }
  } catch { return { auto: true } }
}
const data = reactive(readCache())
function save() {
  try { localStorage.setItem(cacheKey, JSON.stringify(data)) } catch { /* cache is optional */ }
}

export function newer(candidate: string, current: string) {
  if (!stable.test(candidate) || !stable.test(current)) return false
  const local = current.split('.').map(Number)
  const remote = candidate.split('.').map(Number)
  const i = remote.findIndex((part, n) => part !== local[n])
  return i !== -1 && remote[i] > local[i]
}

export const update = reactive({
  data, state: 'idle' as 'idle' | 'checking' | 'ready' | 'downloading' | 'verifying' | 'error',
  asset: '', message: '', received: 0, total: 0,
})
export const available = computed(() => !!data.release && newer(data.release.version, version))
export const installing = computed(() => update.state === 'downloading' || update.state === 'verifying')
export const download = computed(() => {
  const files = data.release?.sizes ?? {}
  const target = update.asset
  const file = files[target] ? target : target.startsWith('Android-') && files['Android-universal.apk']
    ? 'Android-universal.apk' : ''
  const installer = file === 'macOS-universal.dmg' ? 'macOS-universal.app.tar.gz' : file
  const signed = !!files['latest.json'] && !!files[installer] && /\.(exe|msi|AppImage|tar\.gz)$/.test(installer)
  return { file, signed, size: files[signed ? installer : file] || 0 }
})

async function fetchLatest(signal: AbortSignal): Promise<Release> {
  const previous = data.release
  const headers = new Headers()
  if (previous?.etag) headers.set('If-None-Match', previous.etag)
  const res = await fetch(api, { signal, headers, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' })
  if (res.status === 304 && previous) return { ...previous, checked: Date.now() }
  if (res.status === 404) throw Error('暂时没有正式发布的版本。')
  if (res.status === 403 || res.status === 429) throw Error('GitHub 暂时限制了请求频率，请稍后再试。')
  if (!res.ok) throw Error('暂时无法读取 GitHub 发布记录。')
  const body = await res.json()
  const tag = body.tag_name
  if (body.draft || body.prerelease || typeof tag !== 'string' || !tag.startsWith('v') ||
      !stable.test(tag.slice(1)) || !Array.isArray(body.assets)) throw Error('发布信息格式异常，已停止更新。')
  const prefix = 'Momacode-' + tag.slice(1) + '-'
  const sizes: Record<string, number> = {}
  for (const {name, size, state} of body.assets) {
    if (state !== 'uploaded' || typeof name !== 'string' || !Number.isSafeInteger(size) || size <= 0) continue
    if (name === 'latest.json') sizes[name] = size
    else if (name.startsWith(prefix)) sizes[name.slice(prefix.length)] = size
  }
  return { version: tag.slice(1), sizes, etag: res.headers.get('etag') ?? '', checked: Date.now() }
}

export async function checkUpdates(manual = true) {
  if (installing.value || update.state === 'checking') return
  if (!manual && (!data.auto || !navigator.onLine || document.hidden ||
      (data.release && Date.now() - data.release.checked < interval) || Date.now() < (data.retryAt ?? 0))) return
  const previous = update.state
  update.state = 'checking'
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 12000)
  try {
    data.release = await fetchLatest(controller.signal)
    data.retryAt = 0
    update.state = 'ready'
    update.message = ''
  } catch (err) {
    data.retryAt = Date.now() + 60 * 60 * 1000
    if (manual) {
      update.message = controller.signal.aborted ? '检查超时，请检查网络后重试。'
        : err instanceof Error && /[\u4e00-\u9fff]/.test(err.message) ? err.message : '无法连接 GitHub，请检查网络后重试。'
      update.state = 'error'
    } else update.state = previous
  } finally {
    clearTimeout(timer)
    save()
  }
}

export function scheduleChecks() {
  const background = () => { void checkUpdates(false) }
  const timer = window.setTimeout(background, 6000)
  const periodic = window.setInterval(background, interval)
  if (isTauri()) void invoke<string>('release_asset').then(file => { update.asset = file }).catch(() => {})
  document.addEventListener('visibilitychange', background)
  window.addEventListener('online', background)
  return () => {
    clearTimeout(timer)
    clearInterval(periodic)
    document.removeEventListener('visibilitychange', background)
    window.removeEventListener('online', background)
  }
}
export function toggleChecks() {
  data.auto = !data.auto
  save()
  if (data.auto) void checkUpdates(false)
}

export async function openRelease(file?: string) {
  try {
    if (isTauri()) await invoke('open_release', { version: data.release?.version ?? null, asset: file ?? null })
    else window.open(repo + '/latest', '_blank', 'noopener,noreferrer')
  } catch {
    update.message = '无法打开系统浏览器，请访问 ' + repo
    update.state = 'error'
  }
}

export async function install() {
  if (!available.value || !data.release || !download.value.signed || installing.value || update.state === 'checking') return
  update.received = 0
  update.total = download.value.size
  update.state = 'downloading'
  const progress = new Channel<[number, number | null, boolean]>()
  progress.onmessage = ([bytes, total, finished]) => {
    if (finished) update.state = 'verifying'
    else {
      update.received = bytes
      if (total) update.total = total
    }
  }
  try {
    await invoke('install_update', { version: data.release.version, progress })
    update.state = 'ready'
  } catch (err) {
    update.state = 'error'
    update.message = typeof err === 'string' ? err : '更新未完成，请稍后重试。'
  }
}

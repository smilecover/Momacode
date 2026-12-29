import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'

const version = process.env.VERSION
const tag = process.env.RELEASE_TAG
if (!/^\d+\.\d+\.\d+$/.test(version) || tag !== 'v' + version) throw Error('Expected a stable release')
const cli = resolve('node_modules/@tauri-apps/cli/tauri.js')
const targets = {
  'windows-x86_64': 'Windows-x64-Setup.exe',
  'windows-x86_64-msi': 'Windows-x64.msi',
  'windows-i686': 'Windows-x86-Setup.exe',
  'windows-i686-msi': 'Windows-x86.msi',
  'windows-aarch64': 'Windows-arm64-Setup.exe',
  'darwin-x86_64': 'macOS-universal.app.tar.gz',
  'darwin-aarch64': 'macOS-universal.app.tar.gz',
  'linux-x86_64': 'Linux-x64.AppImage',
  'linux-aarch64': 'Linux-arm64.AppImage',
}
const platforms = {}
const signed = new Map()
const key = process.env.TAURI_SIGNING_PRIVATE_KEY?.trim()
const password = process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD?.trim()
if (!key || !password) throw Error('Missing updater signing credentials')
for (const [target, asset] of Object.entries(targets)) {
  const name = 'Momacode-' + version + '-' + asset
  const path = resolve('out', name)
  if (!signed.has(name)) {
    execFileSync(process.execPath, [cli, 'signer', 'sign', '--app-version', version, path], {
      env: { ...process.env, TAURI_SIGNING_PRIVATE_KEY: key, TAURI_SIGNING_PRIVATE_KEY_PASSWORD: password },
      stdio: ['ignore', 'ignore', 'inherit'],
    })
    const signature = readFileSync(path + '.sig', 'utf8').trim()
    if (!signature) throw Error('Missing signature for ' + name)
    signed.set(name, signature)
    unlinkSync(path + '.sig')
  }
  platforms[target] = {
    url: 'https://github.com/smilecover/Momacode/releases/download/' + tag + '/' + name,
    signature: signed.get(name),
  }
}
writeFileSync('out/latest.json', JSON.stringify({ version, pub_date: new Date().toISOString(), platforms }))
console.log('Created signed manifest for', Object.keys(platforms).length, 'updater targets')

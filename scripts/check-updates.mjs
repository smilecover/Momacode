// Exercise the webview side of the native update protocol without network access.
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const calls=[]
let response
globalThis.window = {
  setTimeout, __TAURI_INTERNALS__: {
    transformCallback: () => 1,
    invoke: async (command, args) => {
      calls.push(command)
      if (command === 'install_apk') return response(args)
      if (command !== 'install_update' && command !== 'cancel_apk') throw Error(command)
    },
  },
}
const { module: { checkUpdates, install, cancelDownload, update, download, newer, currentVersion } } =
  await runnerImport('./src/updates.ts')
const version = (Number(currentVersion.split('.')[0])+1)+'.0.0'
const apk = 'Android-arm64-v8a.apk'
const universal = 'Android-universal.apk'
const file = 'Windows-x64-Setup.exe'
const digest = 'a'.repeat(64)
let assets
globalThis.fetch = async () => Response.json({ tag_name:'v'+version, assets })
function asset(name, sha = digest) {
  return {name:'Momacode-'+version+'-'+name, state:'uploaded', size:200, digest:'sha256:'+sha}
}
assert.ok(newer(version,currentVersion))
assert.ok(!newer(currentVersion,currentVersion))
update.asset = apk
assets=[asset(universal), asset(apk)]
await checkUpdates()
assert.equal(download.value.file, apk)
let finish
response = ({progress, asset, size, version:requested, digest:sha}) => {
  assert.equal(requested,version)
  assert.equal(asset,apk)
  assert.equal(size,200)
  assert.equal(sha,digest)
  progress.onmessage([100,200,false])
  return new Promise(resolve=>{ finish=resolve })
}
const running = install()
assert.equal(update.received,100)
await install()
await cancelDownload()
assert.deepEqual(calls,['install_apk','cancel_apk'])
finish('cancelled')
await running
assert.equal(update.state,'ready')

assets=[asset(universal),{...asset(apk),state:'new'}]
await checkUpdates()
assert.equal(download.value.file, universal)
for (const result of ['permission','installer']) {
  response = ({progress,asset}) => {
    assert.equal(asset,universal)
    progress.onmessage([200,200,true])
    assert.equal(update.state,'verifying')
    return result
  }
  await install()
  assert.equal(update.state,'downloaded')
  assert.match(update.message,result==='permission'?/允许/:/确认安装/)
}
response = () => { throw '签名不一致' }
await install()
assert.equal(update.state,'error')
assert.equal(update.message,'签名不一致')
const count=calls.length
assets=[asset(apk,'invalid')]
await checkUpdates()
await install()
assert.equal(update.state,'error')
assert.equal(calls.length,count)
assert.ok(!calls.includes('open_release'))

update.asset=file
assets=[asset(file),{name:'latest.json',state:'uploaded',size:300}]
await checkUpdates()
assert.equal(download.value.signed,true)
await install()
assert.equal(calls.at(-1),'install_update')
console.log('Android 更新流程、校验异常及桌面端更新分流检查通过')

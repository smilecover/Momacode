import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const version = '1.101.0'
export const date = '2026-12-24'
export const cache = process.argv[2] || 'src-tauri/target/rust-reference'
export function verified(file, sha256) {
  const data = readFileSync(join(cache,file))
  if (createHash('sha256').update(data).digest('hex') !== sha256) throw Error('Unexpected Rust release file: ' + file)
  return data
}

// bsdtar turns the verified .tar.xz into a plain tar stream. Reading the stream
// avoids case collisions on Windows (e.g. macro/type paths differing by case).
export async function readDocs(consume) {
  verified('rust-docs.tar.xz','55e7ec0ccd9b87d898077717ed8486b3641bdc87249170727905b13d29a4f10c')
  const child = spawn(process.platform === 'win32' ? 'tar.exe' : 'bsdtar',
    ['-cf','-', '@rust-docs.tar.xz'], { cwd:cache, stdio:['ignore','pipe','inherit'] })
  const exit = new Promise((resolve,reject) => {
    child.on('error',reject)
    child.on('close',code => code ? reject(Error('bsdtar failed ' + code)) : resolve())
  })
  let parts = [], header = null, needed = 512
  for await (const chunk of child.stdout) {
    let start = 0
    while (start < chunk.length) {
      const end = Math.min(start + needed, chunk.length)
      parts.push(chunk.subarray(start,end))
      needed -= end - start
      start = end
      if (needed) continue
      const block = parts.length === 1 ? parts[0] : Buffer.concat(parts)
      parts = []
      needed = 512
      if (!header) {
        const name = block.toString('utf8', 0,100).split('\0')[0]
        const prefix = block.toString('utf8',345,500).split('\0')[0]
        const size = parseInt(block.toString('ascii',124,136),8)
        if (!size) continue
        header = { path:(prefix ? prefix + '/' : '') + name, size }
        needed = Math.ceil(size / 512) * 512
      } else {
        const match = header.path.match(/\/share\/doc\/rust\/html\/((?:std|core|alloc)\/.+\.html)$/)
        if (match) consume(match[1], block.toString('utf8',0,header.size))
        header = null
      }
    }
  }
  await exit
}

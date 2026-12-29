import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crc32 } from 'node:zlib'

const installer = readFileSync(process.argv[2])
const app = readFileSync(process.argv[3])
const pe = app.readUInt32LE(60)
assert.equal(app.readUInt32LE(pe), 0x4550, 'Expected a PE executable')
assert.equal(app.readUInt16LE(pe + 4), 0x8664, 'Expected Windows x64')

// NSIS stores the payload length relative to the start of its first header.
// The checksum omits the 512-byte executable stub prefix and the checksum itself.
const signature = installer.indexOf('NullsoftInst')
assert.ok(signature >= 520, 'Missing NSIS header')
assert.equal(installer.readUInt32LE(signature + 16), installer.length - signature + 8)
assert.equal(crc32(installer.subarray(512, -4)), installer.readUInt32LE(installer.length - 4))
console.log('Verified Windows x64, NSIS payload length and CRC32')

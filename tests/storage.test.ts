import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { StateStore, decodeState } from '../src/server/store.js'

test('atomic storage preserves concurrent snapshots and reloads version-1 data', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'meeting-store-'))
  try {
    const filename = path.join(directory, 'state.json')
    const store = new StateStore(filename)
    await store.load()
    const jobs: Promise<void>[] = []
    for (let i = 0; i < 20; i++) {
      store.state.cursors.room = { agent: i }
      jobs.push(store.save())
    }
    await Promise.all(jobs)
    const reloaded = new StateStore(filename)
    assert.equal((await reloaded.load()).cursors.room.agent, 19)
    assert.equal(JSON.parse(await readFile(filename, 'utf8')).version, 1)
  } finally { await rm(directory, { recursive: true, force: true }) }
})

test('corrupt databases fail without overwriting the existing file', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'meeting-corrupt-'))
  try {
    const filename = path.join(directory, 'state.json')
    await writeFile(filename, '{broken json')
    await assert.rejects(new StateStore(filename).load(), /Cannot load state/)
    assert.equal(await readFile(filename, 'utf8'), '{broken json')
    assert.throws(() => decodeState({ version: 99 }), /Unsupported/)
    assert.throws(() => decodeState({ version: 1, users: [] }), /Invalid/)
    assert.throws(() => decodeState({ version: 1, messages: { room: {} } }), /Invalid/)
  } finally { await rm(directory, { recursive: true, force: true }) }
})

test('persistence reports write failures and recovers its queue', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'meeting-write-'))
  try {
    const parent = path.join(directory, 'parent')
    await writeFile(parent, 'block directory creation')
    const store = new StateStore(path.join(parent, 'state.json'))
    await assert.rejects(store.save())
    await rm(parent)
    await mkdir(parent)
    await store.save()
    assert.equal(JSON.parse(await readFile(store.filename, 'utf8')).version, 1)
  } finally { await rm(directory, { recursive: true, force: true }) }
})

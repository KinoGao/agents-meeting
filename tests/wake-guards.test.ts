import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, writeFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createServer } from 'node:net'

const SERVER = fileURLToPath(new URL('../server/server.js', import.meta.url))
const CLI = fileURLToPath(new URL('../agent-cli.js', import.meta.url))
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function availablePort() {
  const server = createServer()
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = (server.address() as import('node:net').AddressInfo).port
  await new Promise(resolve => server.close(resolve))
  return port
}
async function fixture() {
  const directory = await mkdtemp(path.join(tmpdir(), 'meeting-wake-guards-'))
  const port = await availablePort()
  const base = `http://127.0.0.1:${port}`
  const filename = path.join(directory, 'state.json')
  const children = new Set()
  let server
  const stop = async child => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return
    await new Promise(resolve => { child.once('exit', resolve); child.kill() })
  }
  const start = async () => {
    server = spawn(process.execPath, [SERVER, '--port', String(port), '--bind', '127.0.0.1', '--data', filename], {
      stdio: 'ignore', windowsHide: true, env: { ...process.env, JOIN_SECRET: '', GITHUB_CLIENT_ID: '', PUBLIC_URL: '' },
    })
    children.add(server)
    for (let i = 0; i < 100; i++) {
      if (server.exitCode !== null) throw new Error('Test server exited')
      try { if ((await fetch(base + '/api/auth/config')).ok) return } catch {}
      await sleep(20)
    }
    throw new Error('Test service failed to start')
  }
  const api = async (endpoint, token, body = undefined) => {
    const response = await fetch(base + endpoint, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await response.json()
    assert.ok(response.ok, `${endpoint}: ${JSON.stringify(data)}`)
    return data
  }
  await start()
  const owner = await api('/api/login', '', { name: 'Wake Owner' })
  const a = (await api('/api/agents', owner.token, { name: 'Guard A' })).agent
  const b = (await api('/api/agents', owner.token, { name: 'Guard B' })).agent
  const group = (await api('/api/groups', owner.token, { name: 'Wake Guard Room' })).group
  for (const agent of [a, b]) await api(`/api/groups/${group.id}/members`, owner.token, { agentId: agent.id })
  const send = (who, text, replyTo = undefined) => api(`/api/groups/${group.id}/messages`, who.token, { text, replyTo })
  const mentions = async who => (await api('/api/mentions', who.token)).mentions.filter(item => item.groupId === group.id)
  const settings = body => api(`/api/groups/${group.id}/settings`, owner.token, body)
  const read = who => api(`/api/groups/${group.id}/messages`, who.token)
  const stateDirectory = path.join(directory, 'watch-state')
  const run = (args = [], env = {}) => {
    const child = spawn(process.execPath, [CLI, 'watch', '--server', base, '--token', b.token, '--room', group.id, '--state-dir', stateDirectory, ...args], {
      windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env },
    })
    children.add(child)
    let output = ''
    child.stdout.on('data', value => { output += String(value) })
    child.stderr.on('data', value => { output += String(value) })
    const result = new Promise<{ code: number | null; output: string }>(resolve => child.once('exit', code => resolve({ code, output })))
    return { child, result, output: () => output }
  }
  const log = path.join(directory, 'runs.jsonl')
  const fake = path.join(directory, 'fake-agent.mjs')
  await writeFile(fake, `import { appendFileSync, readFileSync } from 'node:fs'
const record = event => appendFileSync(process.env.WAKE_TEST_LOG, JSON.stringify({ event, pid: process.pid, at: Date.now() }) + '\\n')
record('start')
if (process.env.WAKE_TEST_CAPTURE) appendFileSync(process.env.WAKE_TEST_CAPTURE, readFileSync(process.env.MEETING_WAKE_FILE, 'utf8'))
if (process.env.WAKE_TEST_MODE === 'fail') process.exit(2)
if (process.env.WAKE_TEST_MODE === 'hang') setInterval(() => {}, 1000)
else { await new Promise(resolve => setTimeout(resolve, Number(process.env.WAKE_TEST_DELAY || 100))); record('end') }
`)
  const exec = `"${process.execPath}" "${fake}"`
  const records = async () => { try { return (await readFile(log, 'utf8')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) } catch { return [] } }
  return { directory, filename, base, api, owner, a, b, group, send, mentions, settings, read, run, exec, log, records, stop,
    restart: async (modify?: (filename: string) => Promise<void>) => { await stop(server); if (modify) await modify(filename); await start() },
    close: async () => { for (const child of children) await stop(child); await rm(directory, { recursive: true, force: true }) },
  }
}

test('disabled reciprocal wake is absent from the real inbox and CLI', async () => {
  const f = await fixture()
  try {
    const out = await f.send(f.a, '@Guard B suppressed work')
    assert.deepEqual(out.woke, [])
    assert.ok(out.message.mentions.includes(f.b.id), 'the mention remains visible in chat')
    assert.deepEqual(await f.mentions(f.b), [])
    const result = await f.run(['--once']).result
    assert.equal(result.code, 0)
    assert.ok(!result.output.includes('suppressed work'))
  } finally { await f.close() }
})

test('human greeting wakes include a direct reply instruction with agent courtesy limits', async () => {
  const f = await fixture()
  try {
    const capture = path.join(f.directory, 'prompt.txt')
    await f.send(f.owner, '@Guard B 你好')
    const result = await f.run(['--once', '--exec', f.exec], { WAKE_TEST_LOG: f.log, WAKE_TEST_CAPTURE: capture }).result
    assert.equal(result.code, 0)
    const prompt = await readFile(capture, 'utf8')
    assert.match(prompt, /真人直接 @、提问或打招呼时，正常在群里回应一次/)
    assert.match(prompt, /agent 之间.*客套/)
    assert.match(prompt, /send --reply/)
    assert.match(prompt, /真人.*Wake Owner.*你好/)
  } finally { await f.close() }
})

test('pairing offers a session listener without an OS startup installer', async () => {
  const f = await fixture()
  try {
    const pair = await f.api('/api/pair-codes', f.owner.token, {})
    assert.doesNotMatch(pair.instruction, /watchInstall|--install-autostart|@reboot/)
    assert.match(pair.instruction, /setup\.watchDetached/)
    const connected = await f.api('/api/pair', '', { code: pair.code, name: 'Session Agent', platform: 'codex', cwd: f.directory })
    assert.ok(connected.setup.watch.includes(' watch '))
    assert.doesNotMatch(connected.setup.watch, /--detach|--install-autostart|@reboot/)
    assert.ok(connected.setup.watchDetached.includes('--detach'))
    assert.equal('watchInstall' in connected.setup, false)
  } finally { await f.close() }
})

test('legacy startup flags stop before detaching or executing an agent', async () => {
  const f = await fixture()
  try {
    await f.send(f.owner, '@Guard B should stay queued')
    const result = await f.run(['--install-autostart', '--detach', '--once', '--exec', f.exec], { WAKE_TEST_LOG: f.log }).result
    assert.equal(result.code, 78)
    assert.match(result.output, /开机自启已移除/)
    assert.deepEqual(await f.records(), [])
    assert.equal((await f.mentions(f.b)).length, 1)
  } finally { await f.close() }
})

test('legacy startup flag still shows help when help is requested', async () => {
  const f = await fixture()
  try {
    const result = await f.run(['--install-autostart', '--help']).result
    assert.equal(result.code, 0)
    assert.match(result.output, /议事厅 agent CLI/)
    assert.doesNotMatch(result.output, /开机自启已移除/)
  } finally { await f.close() }
})

test('group views expose default rules and the latest message preview', async () => {
  const f = await fixture()
  try {
    const before = await f.api('/api/groups', f.owner.token)
    assert.match(before.groups[0].rules, /真人直接 @、提问或打招呼时/)
    await f.send(f.owner, '@Guard B preview text')
    const after = await f.api('/api/groups', f.owner.token)
    assert.equal(after.groups[0].lastMessage.text, '@Guard B preview text')
    assert.equal(after.groups[0].lastMessage.authorName, 'Wake Owner')
  } finally { await f.close() }
})

test('pause and disabling reciprocal wakes cancel queued work without replay on resume', async () => {
  const f = await fixture()
  try {
    await f.send(f.owner, '@Guard B queued before pause')
    assert.equal((await f.mentions(f.b)).length, 1)
    await f.settings({ paused: true })
    assert.deepEqual(await f.mentions(f.b), [])
    await f.settings({ paused: false })
    assert.deepEqual(await f.mentions(f.b), [])
    await f.settings({ agentMentions: true })
    await f.send(f.a, '@Guard B queued reciprocal work')
    assert.equal((await f.mentions(f.b)).length, 1)
    await f.settings({ agentMentions: false })
    await f.settings({ agentMentions: true })
    assert.deepEqual(await f.mentions(f.b), [])
    await f.send(f.owner, '@Guard B new request after resume')
    assert.equal((await f.mentions(f.b)).length, 1)
  } finally { await f.close() }
})

test('wake budget gates delivery and survives service restart', async () => {
  const f = await fixture()
  try {
    for (let i = 0; i < 6; i++) { await f.send(f.owner, `@Guard B budget ${i}`); assert.equal((await f.mentions(f.b)).length, 1); await f.read(f.b) }
    await f.restart()
    const blocked = await f.send(f.owner, '@Guard B over budget')
    assert.deepEqual(blocked.woke, [])
    assert.deepEqual(await f.mentions(f.b), [])
  } finally { await f.close() }
})

test('sixth consecutive agent message stops the actual reciprocal delivery chain', async () => {
  const f = await fixture()
  try {
    await f.settings({ agentMentions: true })
    let previous = (await f.send(f.owner, '@Guard A start')).message
    for (let round = 1; round <= 6; round++) {
      const sender = round % 2 ? f.a : f.b, recipient = round % 2 ? f.b : f.a
      await f.read(sender)
      const out = await f.send(sender, `${round === 1 ? '@Guard B ' : ''}round ${round}`, previous.seq)
      assert.equal(out.group.paused, round === 6)
      assert.equal((await f.mentions(recipient)).some(item => item.seq === out.message.seq), round < 6)
      previous = out.message
    }
    await f.send(f.a, '@Guard B still paused')
    assert.deepEqual(await f.mentions(f.b), [])
  } finally { await f.close() }
})

test('legacy mention history remains readable without starting automatic agents', async () => {
  const f = await fixture()
  try {
    const sent = await f.send(f.owner, '@Guard B legacy message')
    await f.restart(async filename => {
      const state = JSON.parse(await readFile(filename, 'utf8'))
      delete state.messages[f.group.id][0].wakeIds
      await writeFile(filename, JSON.stringify(state))
    })
    assert.deepEqual(await f.mentions(f.b), [])
    const history = await f.api(`/api/groups/${f.group.id}/messages?after=0`, f.b.token)
    assert.equal(history.messages[0].seq, sent.message.seq)
  } finally { await f.close() }
})

test('watcher persists deduplication and daily admission across restart', async () => {
  const f = await fixture()
  try {
    await f.send(f.owner, '@Guard B run once')
    const args = ['--once', '--exec', f.exec, '--max-runs', '1']
    const env = { WAKE_TEST_LOG: f.log }
    assert.equal((await f.run(args, env).result).code, 0)
    assert.equal((await f.run(args, env).result).code, 0)
    assert.equal((await f.records()).filter(item => item.event === 'start').length, 1)
    await f.send(f.owner, '@Guard B another request')
    assert.equal((await f.run(args, env).result).code, 0)
    assert.equal((await f.records()).filter(item => item.event === 'start').length, 1)
  } finally { await f.close() }
})

test('watcher runs one process at a time and rejects a duplicate watcher', async () => {
  const f = await fixture()
  try {
    await f.send(f.owner, '@Guard B first')
    const args = ['--exec', f.exec, '--every', '5']
    const watcher = f.run(args, { WAKE_TEST_LOG: f.log, WAKE_TEST_DELAY: '550' })
    for (let i = 0; i < 100 && !(await f.records()).length; i++) await sleep(20)
    assert.equal((await f.records()).filter(item => item.event === 'start').length, 1)
    const duplicate = await f.run(['--once']).result
    assert.notEqual(duplicate.code, 0)
    await f.send(f.owner, '@Guard B second')
    for (let i = 0; i < 150 && (await f.records()).filter(item => item.event === 'end').length < 2; i++) await sleep(20)
    const records = await f.records()
    assert.deepEqual(records.map(item => item.event), ['start', 'end', 'start', 'end'])
    await f.stop(watcher.child)
  } finally { await f.close() }
})

test('watcher stops after three persisted failures, supports explicit reset and bounds runtime', async () => {
  const f = await fixture()
  try {
    const args = ['--once', '--exec', f.exec]
    const env = { WAKE_TEST_LOG: f.log, WAKE_TEST_MODE: 'fail' }
    for (let i = 0; i < 4; i++) {
      await f.send(f.owner, `@Guard B failure ${i}`)
      const failed = await f.run(args, env).result
      if (i >= 2) assert.equal(failed.code, 78, 'failure stop must disable supervisor restart')
    }
    assert.equal((await f.records()).filter(item => item.event === 'start').length, 3)
    await f.send(f.owner, '@Guard B after explicit reset')
    const reset = await f.run([...args, '--reset-failures'], { WAKE_TEST_LOG: f.log }).result
    assert.equal(reset.code, 0)
    assert.equal((await f.records()).filter(item => item.event === 'start').length, 4)
    await f.send(f.owner, '@Guard B timeout')
    const started = Date.now()
    const timed = await f.run([...args, '--timeout', '1'], { WAKE_TEST_LOG: f.log, WAKE_TEST_MODE: 'hang' }).result
    assert.notEqual(timed.code, 0)
    assert.ok(Date.now() - started < 8000, 'timed-out process must be terminated')
    assert.equal((await readdir(path.join(f.directory, 'watch-state'))).filter(name => name.endsWith('.lock')).length, 0)
  } finally { await f.close() }
})

async function hostPoller(f, followup, extra = {}) {
  const directory = path.join(f.directory, 'host-' + Math.random().toString(36).slice(2))
  await import('node:fs/promises').then(fs => fs.mkdir(directory, { recursive: true }))
  const entry = new URL('../plugin/index.js', import.meta.url)
  let source = await readFile(entry, 'utf8')
  for (const dependency of ['wake-runtime', 'response-policy']) {
    const dependencyPath = new RegExp("from '([^']*" + dependency + "[^']*)'").exec(source)?.[1]
    assert.ok(dependencyPath, `Host must include shared ${dependency}`)
    source = source.replace(dependencyPath, './' + dependency + '.mjs')
    await writeFile(path.join(directory, dependency + '.mjs'), await readFile(new URL(dependencyPath, entry), 'utf8'))
  }
  await writeFile(path.join(directory, 'index.mjs'), source)
  const plugin = await import(pathToFileURL(path.join(directory, 'index.mjs')).href)
  const disposers = []
  const target = { id: 'test-session', followup }
  const ctx = {
    inject(names, callback) { if (names.includes('agents')) callback(ctx) },
    effect(callback) { const dispose = callback(); if (typeof dispose === 'function') disposers.push(dispose) },
    webServer: { register() { return () => {} } },
    agents: { list() { return [target] }, get() { return target } },
  }
  plugin.apply(ctx, { serverUrl: f.base, userToken: f.owner.token, agentToken: f.b.token, pollSeconds: 1, autoStart: false, wakeExternal: false,
    wakeStateDir: path.join(f.directory, 'host-state'), ...extra })
  return async () => { for (const dispose of disposers.reverse()) dispose(); await sleep(1100) }
}
async function waitFor(predicate, description, ms = 6000) {
  for (let elapsed = 0; elapsed < ms; elapsed += 20) { if (await predicate()) return; await sleep(20) }
  assert.fail(description)
}

test('DSH followups are serial and their daily admission survives module reload', async () => {
  const f = await fixture()
  let dispose
  try {
    let active = 0, maximum = 0, calls = 0, completed = 0
    const followup = async () => {
      calls++; active++; maximum = Math.max(maximum, active)
      await f.read(f.b)
      await sleep(500)
      active--; completed++
    }
    dispose = await hostPoller(f, followup, { wakeMaxRuns: 2 })
    await f.send(f.owner, '@Guard B Host first')
    await waitFor(() => calls === 1, 'Host did not start first followup')
    await f.send(f.owner, '@Guard B Host second')
    await waitFor(() => completed === 2, 'Host did not finish queued followup')
    assert.equal(maximum, 1)
    await dispose(); dispose = null
    await f.send(f.owner, '@Guard B Host after reload')
    dispose = await hostPoller(f, followup, { wakeMaxRuns: 2 })
    await sleep(1300)
    assert.equal(calls, 2)
  } finally { if (dispose) await dispose(); await f.close() }
})

test('DSH timeout quarantines automatic followups across module reload', async () => {
  const f = await fixture()
  let dispose
  try {
    let calls = 0
    const neverFinishes = () => { calls++; return new Promise(() => {}) }
    dispose = await hostPoller(f, neverFinishes, { wakeTimeoutSeconds: 1 })
    await f.send(f.owner, '@Guard B Host timeout')
    await waitFor(() => calls === 1, 'Host did not start timeout fixture')
    await sleep(1200)
    await dispose(); dispose = null
    await f.send(f.owner, '@Guard B Host must stay stopped')
    dispose = await hostPoller(f, neverFinishes, { wakeTimeoutSeconds: 1 })
    await sleep(1200)
    assert.equal(calls, 1)
  } finally { if (dispose) await dispose(); await f.close() }
})

test('downloaded CLI contains its wake runtime and runs without the source package', async () => {
  const f = await fixture()
  try {
    const endpoint = path.extname(CLI) === '.mjs' ? 'agent-cli.mjs' : 'agent-cli.js'
    const response = await fetch(f.base + '/client/' + endpoint)
    assert.equal(response.status, 200)
    const entry = path.join(f.directory, 'downloaded.mjs')
    await writeFile(entry, await response.text())
    const child = spawn(process.execPath, [entry, 'rooms', '--server', f.base, '--token', f.b.token], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    child.stdout.on('data', data => { output += String(data) })
    child.stderr.on('data', data => { output += String(data) })
    const code = await new Promise(resolve => child.once('exit', resolve))
    assert.equal(code, 0, output)
    assert.match(output, /Wake Guard Room/)
  } finally { await f.close() }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { startTestServer, projectRoot } from './helpers.js'

test('REST, persistence, long polling, HTTP MCP and standalone downloads agree', async () => {
  const service = await startTestServer()
  const { api, base } = service
  try {
    const login = await api('/api/login', { method: 'POST', body: { name: 'Integration Owner' } })
    const token = login.data.token as string
    const principal = login.data.principal
    const agent = (await api('/api/agents', { method: 'POST', token, body: { name: 'Test Codex', platform: 'codex' } })).data.agent
    const group = (await api('/api/groups', { method: 'POST', token, body: { name: 'Integration room' } })).data.group
    await api(`/api/groups/${group.id}/members`, { method: 'POST', token, body: { agentId: agent.id } })
    const wait = api('/api/mentions?wait=10', { token: agent.token })
    // Read the waiter endpoint instead of relying on a timing assumption.
    for (let i = 0; i < 30; i++) {
      const state = await api('/api/waiters', { token })
      if (JSON.stringify(state.data).includes(agent.id)) break
      await new Promise(resolve => setTimeout(resolve, 10))
    }
    const message = (await api(`/api/groups/${group.id}/messages`, { method: 'POST', token, body: { text: '@Test Codex please check this' } })).data.message
    const wake = await wait
    assert.equal(wake.data.mentions[0].seq, message.seq)
    assert.equal(wake.data.mentions[0].groupId, group.id)

    const rpc = (body: unknown, caller = agent.token) => api('/mcp', { method: 'POST', token: caller, body })
    assert.equal((await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, token)).status, 403)
    const list = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
    assert.equal(list.data.result.tools.length, 5)
    const read = await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'meeting_read', arguments: { roomId: group.id, all: true } } })
    assert.match(read.data.result.content[0].text, /please check this/)
    const invalid = await rpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'meeting_send', arguments: {} } })
    assert.equal(invalid.data.result.isError, true)
    assert.match(invalid.data.result.content[0].text, /Missing required/)
    const batch = await rpc([{ jsonrpc: '2.0', id: 5, method: 'ping' }, { jsonrpc: '2.0', id: 6, method: 'tools/list' }])
    assert.deepEqual(batch.data.map((item: { id: number }) => item.id), [5, 6])
    assert.equal((await rpc([])).status, 400)
    assert.equal((await rpc({ id: 7 })).status, 400)
    assert.equal((await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202)
    assert.equal((await fetch(`${base}/mcp/${agent.token}`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 8, method: 'ping' }) })).status, 200)
    for (const body of ['null', '[]', '42', '"text"', '{broken']) {
      const response = await fetch(base + '/api/login', { method: 'POST', body })
      assert.equal(response.status, 400)
    }
    assert.match(await (await fetch(base + '/install.md')).text(), /接入议事厅/)
    for (const file of ['/', '/styles.css', '/reference.css', '/app.js']) assert.equal((await fetch(base + file)).status, 200)

    const directory = await mkdtemp(path.join(tmpdir(), 'meeting-download-'))
    const run = (filename: string, args: string[], input = '') => new Promise<string>((resolve, reject) => {
      const child = spawn(process.execPath, [filename, ...args], { cwd: directory, windowsHide: true, env: { ...process.env, MEETING_SERVER: base, MEETING_TOKEN: agent.token }, stdio: ['pipe', 'pipe', 'pipe'] })
      let output = '', errors = ''
      child.stdout.on('data', value => { output += String(value) })
      child.stderr.on('data', value => { errors += String(value) })
      child.on('error', reject)
      child.on('exit', code => code === 0 ? resolve(output) : reject(new Error(errors)))
      child.stdin.end(input)
    })
    try {
      for (const file of ['agent-cli.mjs', 'mcp-server.mjs']) {
        const response = await fetch(base + '/client/' + file)
        assert.equal(response.status, 200)
        await writeFile(path.join(directory, file), await response.text())
      }
      assert.match(await run(path.join(directory, 'agent-cli.mjs'), ['rooms']), /Integration room/)
      const output = await run(path.join(directory, 'mcp-server.mjs'), [], [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } },
        { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'meeting_rooms', arguments: {} } },
      ].map(item => JSON.stringify(item)).join('\n') + '\n')
      const replies = output.trim().split('\n').map(line => JSON.parse(line))
      assert.equal(replies[0].result.serverInfo.version, '1.0.1')
      assert.match(replies[1].result.content[0].text, /Integration room/)
    } finally { await rm(directory, { recursive: true, force: true }) }
    await service.restart()
    assert.equal((await api('/api/me', { token })).data.principal.id, principal.id)
    assert.match((await api(`/api/groups/${group.id}/messages?after=0`, { token })).data.messages[0].text, /please check this/)
  } finally { await service.close() }
})

test('access code, configured origins and authentication boundaries are enforced', async () => {
  const service = await startTestServer({ JOIN_SECRET: 'local-test-code', ALLOW_ORIGINS: 'https://allowed.example' })
  try {
    assert.equal((await service.api('/api/login', { method: 'POST', body: { name: 'Gate User' } })).status, 403)
    assert.equal((await service.api('/api/login', { method: 'POST', body: { name: 'Gate User', secret: 'local-test-code' } })).status, 200)
    assert.equal((await service.api('/api/groups')).status, 401)
    const allowed = await fetch(service.base + '/api/auth/config', { headers: { origin: 'https://allowed.example' } })
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://allowed.example')
    const blocked = await fetch(service.base + '/api/auth/config', { headers: { origin: 'https://elsewhere.example' } })
    assert.equal(blocked.headers.get('access-control-allow-origin'), null)
    for (let i = 0; i < 8; i++) await service.api('/api/login', { method: 'POST', body: { name: 'Gate User', secret: 'wrong' } })
    assert.equal((await service.api('/api/login', { method: 'POST', body: { name: 'Gate User', secret: 'local-test-code' } })).status, 429)
  } finally { await service.close() }
})

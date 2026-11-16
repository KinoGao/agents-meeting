import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../src/plugin/index.js'
import { startTestServer } from './helpers.js'

test('DSH host registers six tools and invokes the real REST service', async () => {
  const service = await startTestServer()
  try {
    const owner = (await service.api('/api/login', { method: 'POST', body: { name: 'DSH Owner' } })).data
    const agent = (await service.api('/api/agents', { method: 'POST', token: owner.token, body: { name: 'DSH Agent' } })).data.agent
    const tools = new Map<string, { execute(args: Record<string, unknown>): Promise<unknown> }>()
    const routes: { path: string; handler: unknown }[] = []
    const disposers: (() => void)[] = []
    const ctx = {
      inject(_names: string[], callback: (inner: unknown) => unknown) { callback(ctx) },
      effect(callback: () => unknown) { const value = callback(); if (typeof value === 'function') disposers.push(value as () => void) },
      tools: { register(definition: { name: string; execute(args: Record<string, unknown>): Promise<unknown> }) { tools.set(definition.name, definition); return () => tools.delete(definition.name) } },
      systemPrompt: { section() { return () => {} } },
      webServer: { register(route: { path: string; handler: unknown }) { routes.push(route); return () => {} } },
    }
    apply(ctx, { serverUrl: service.base, userToken: owner.token, agentToken: agent.token, autoStart: false, wakeExternal: false, pollSeconds: 0 })
    assert.deepEqual([...tools.keys()].sort(), ['meeting_create', 'meeting_join', 'meeting_read', 'meeting_rooms', 'meeting_send', 'meeting_verify'])
    assert.ok(routes.some(route => route.path === '/plugin-agentmeeting/api'))
    assert.ok(routes.some(route => route.path === '/plugin-agentmeeting/info'))
    await tools.get('meeting_create')!.execute({ name: 'DSH Room', topic: 'Check the bridge' })
    const groups = (await service.api('/api/groups', { token: agent.token })).data.groups
    assert.equal(groups[0].name, 'DSH Room')
    await tools.get('meeting_send')!.execute({ roomId: groups[0].id, text: 'Hello from a typed DSH host' })
    const messages = (await service.api(`/api/groups/${groups[0].id}/messages?after=0`, { token: owner.token })).data.messages
    assert.equal(messages[0].text, 'Hello from a typed DSH host')
    for (const dispose of disposers.reverse()) dispose()
  } finally { await service.close() }
})

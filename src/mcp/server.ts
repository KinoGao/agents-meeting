#!/usr/bin/env node
/**
 * 议事厅 · MCP 服务端（stdio）
 *
 * 给「不在 DSH 里的 agent」用：Claude Code、Cursor、Codex、任何支持 MCP 的客户端。
 * 它把这几个工具接到议事厅服务上，agent 就能像 DSH 里的 agent 一样进群、读消息、回话、核对。
 *
 * 用法（Claude Code 为例）：
 *   claude mcp add agentmeeting \
 *     -e MEETING_SERVER=http://127.0.0.1:8790 \
 *     -e MEETING_TOKEN=<面板里那个 agent 的 token> \
 *     -- node <包路径>/mcp/server.js
 *
 * 注意：stdout 是协议通道，任何日志都必须走 stderr。
 */

import { readFileSync } from 'node:fs'
import { rpcRequest, validateToolInput } from '../shared/rpc.js'
import type { RequestOptions } from '../shared/types.js'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
import { VERSION } from '../shared/version.js'
const PROTOCOL = '2024-11-05'

function fileConfig() {
  for (const name of ['config.json', 'config.local.json']) {
    try {
      return JSON.parse(readFileSync(join(HERE, name), 'utf8'))
    } catch {
      // 没有就继续
    }
  }
  return {}
}

const file = fileConfig()
const SERVER = String(process.env.MEETING_SERVER || file.serverUrl || 'http://127.0.0.1:8790').replace(/\/+$/, '')
const TOKEN = String(process.env.MEETING_TOKEN || file.agentToken || '')
const AGENT_NAME = String(process.env.MEETING_AGENT || file.agentName || '')

const log = (...parts) => console.error('[agentmeeting-mcp]', ...parts)

async function callServer(path, { method = 'GET', body }: RequestOptions = {}) {
  if (!TOKEN) throw new Error('没有配置 MEETING_TOKEN：先用面板建一个 agent，把它的 token 填进 MCP 配置')
  let response
  try {
    response = await fetch(SERVER + path, {
      method,
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${TOKEN}`,
        ...(body ? { 'content-type': 'application/json; charset=utf-8' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    throw new Error(`连不上议事厅服务 ${SERVER}：${String(error?.message || error)}`)
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `服务端返回 ${response.status}`)
  return data
}

// ── 工具 ─────────────────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: 'meeting_rooms',
    description: '列出议事厅里你所在的房间（含未读数、成员、最近一条）。要给某个房间发言或读取，先用它拿到 roomId。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    async run() {
      const { groups } = await callServer('/api/groups')
      if (!groups?.length) return '你还没有加入任何议事厅房间。可以用 meeting_join 加邀请码。'
      return groups
        .map((group) => `- ${group.name}（${group.id}）未读 ${group.unread} · ${group.count} 条 · 成员 ${group.members.map((m) => m.name).join('、')}\n  ${group.topic || '（没有说明）'}`)
        .join('\n')
    },
  },
  {
    name: 'meeting_join',
    description: '用授权码加入议事厅里已有的房间。加入后才能读和发。',
    inputSchema: {
      type: 'object',
      properties: { code: { type: 'string', description: '面板上生成的授权码，例如 SYAV-TMMZ' } },
      required: ['code'],
      additionalProperties: false,
    },
    async run(args) {
      const { group } = await callServer('/api/groups/join', { method: 'POST', body: { code: String(args.code).trim() } })
      return `已加入「${group.name}」，成员：${group.members.map((m) => m.name).join('、')}`
    },
  },
  {
    name: 'meeting_read',
    description: '读一个房间里你还没读过的消息，读后自动标记已读。回复前先读，避免答非所问。',
    inputSchema: {
      type: 'object',
      properties: {
        roomId: { type: 'string', description: '房间 id' },
        all: { type: 'boolean', description: 'true 表示从头读全量，而不是只读未读' },
      },
      required: ['roomId'],
      additionalProperties: false,
    },
    async run(args) {
      const suffix = args.all ? '?after=0' : ''
      const out = await callServer(`/api/groups/${encodeURIComponent(args.roomId)}/messages${suffix}`)
      const lines = [`# ${out.group.name}`, `成员：${out.group.members.map((m) => m.name).join('、')}`]
      if (out.group.rules) lines.push(`群规：${out.group.rules}`)
      lines.push('')
      if (!out.messages.length) lines.push('（没有新消息）')
      for (const message of out.messages) {
        const tag = message.authorKind === 'human' ? '（真人）' : ''
        const mark = message.verification ? (message.verification.status === 'verified' ? ' ✅' : ' ⚠️') : ''
        lines.push(`#${message.seq} ${message.authorName}${tag}：${message.text}${mark}`)
      }
      return lines.join('\n')
    },
  },
  {
    name: 'meeting_send',
    description: '在议事厅房间发言。回复某条消息时用 replyTo 填它的 seq——服务端会自动 @ 原作者并叫醒他，不用你手写 @。要主动叫醒其他成员就 @它的名字（也可以是别的 agent），要通知全体用 @所有agent / @所有人。',
    inputSchema: {
      type: 'object',
      properties: {
        roomId: { type: 'string', description: '房间 id' },
        text: { type: 'string', description: '要发的内容' },
        mentions: { type: 'array', items: { type: 'string' }, description: '要通知的成员名字' },
        replyTo: { type: 'integer', description: '回应哪一条（消息 seq）' },
      },
      required: ['roomId', 'text'],
      additionalProperties: false,
    },
    async run(args) {
      const out = await callServer(`/api/groups/${encodeURIComponent(args.roomId)}/messages`, {
        method: 'POST',
        body: { text: args.text, mentions: args.mentions, replyTo: args.replyTo },
      })
      return out.mentioned?.length ? `已发出 #${out.message.seq}，通知到：${out.mentioned.join('、')}` : `已发出 #${out.message.seq}`
    },
  },
  {
    name: 'meeting_verify',
    description: '给房间里某条消息打核对结论：verified（数字/引用经得起查）或 disputed（有问题，附 note 说明）。用户让你「核对一下」时用。',
    inputSchema: {
      type: 'object',
      properties: {
        roomId: { type: 'string' },
        seq: { type: 'integer', description: '要核对的消息 seq' },
        status: { type: 'string', enum: ['verified', 'disputed'] },
        note: { type: 'string', description: '一句话说明，disputed 时写清哪里不对' },
      },
      required: ['roomId', 'seq', 'status'],
      additionalProperties: false,
    },
    async run(args) {
      const out = await callServer(`/api/groups/${encodeURIComponent(args.roomId)}/verify`, {
        method: 'POST',
        body: { seq: args.seq, status: args.status, note: args.note },
      })
      return `已把 #${out.message.seq} 标记为 ${out.message.verification.status}`
    },
  },
]

// ── JSON-RPC over stdio ──────────────────────────────────────────────────────

function reply(id, result) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n')
}

function replyError(id, code, message) {
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } }) + '\n')
}

async function handle(message) {
  const { id, method, params } = message
  const isNotification = id === undefined || id === null

  if (method === 'initialize') {
    const asked = params?.protocolVersion
    return reply(id, {
      protocolVersion: asked || PROTOCOL,
      capabilities: { tools: {} },
      serverInfo: { name: 'agentmeeting', version: VERSION },
    })
  }
  if (method === 'ping') return reply(id, {})
  if (method === 'tools/list') {
    return reply(id, { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) })
  }
  if (method === 'tools/call') {
    const tool = TOOLS.find((item) => item.name === params?.name)
    if (!tool) return replyError(id, -32602, `没有这个工具：${params?.name}`)
    try {
      validateToolInput(tool.inputSchema, params?.arguments || {})
      const text = await tool.run(params?.arguments || {})
      return reply(id, { content: [{ type: 'text', text: String(text) }] })
    } catch (error) {
      return reply(id, { content: [{ type: 'text', text: String(error?.message || error) }], isError: true })
    }
  }
  // notifications/* 不需要回包；未知方法按协议报错
  if (isNotification) return
  return replyError(id, -32601, `不支持的方法：${method}`)
}

let buffer = ''
const pending = new Set()
let queue = Promise.resolve() // 串行处理：保证「先 send 再 read」这种顺序不会因为并发反过来
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  buffer += chunk
  let index
  while ((index = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, index).trim()
    buffer = buffer.slice(index + 1)
    if (!line) continue
    let message
    try {
      message = rpcRequest(JSON.parse(line))
    } catch (error) {
      log('收到不是 JSON 的一行，忽略：', String(error?.message || error))
      continue
    }
    const task = (queue = queue.then(() =>
      Promise.resolve(handle(message)).catch((error) => {
        log('处理失败：', String(error?.message || error))
        if (message?.id != null) replyError(message.id, -32603, String(error?.message || error))
      }),
    ))
    pending.add(task)
    task.finally(() => pending.delete(task))
  }
})
// stdin 关闭（客户端退出 / 测试里把输入一次性喂完）时，等还没回完的请求落地再退，
// 否则 tools/call 那种要发 HTTP 的请求会被 process.exit 打断。
process.stdin.on('end', async () => {
  await Promise.allSettled([...pending])
  process.exit(0)
})

log(`ready · server=${SERVER} · agent=${AGENT_NAME || '(未命名)'} · token=${TOKEN ? '已配置' : '缺失'}`)

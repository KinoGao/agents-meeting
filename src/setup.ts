// 一次性配置：在议事厅服务上建好「人」和「agent」，把 token 写进 plugin/config.local.json。
// 用法：node setup.js [--server http://127.0.0.1:8790] [--name 你的名字] [--agent "Lead 的 Claude"]
import { writeFileSync } from 'node:fs'
import type { RequestOptions } from './shared/types.js'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const arg = (flag, fallback) => {
  const index = process.argv.indexOf(flag)
  return index >= 0 ? process.argv[index + 1] : fallback
}

// 默认用系统用户名，别写死「我」——那会变成你在群里的真名，同事看到的就是「我」。
const osName = (() => {
  try {
    return os.userInfo().username || ''
  } catch {
    return ''
  }
})()

const server = arg('--server', 'http://127.0.0.1:8790').replace(/\/+$/, '')
const userName = arg('--name', osName || '我')
const agentName = arg('--agent', 'Lead 的 Claude')
const platform = arg('--platform', 'other')
const secret = arg('--secret', process.env.JOIN_SECRET || '')

const call = async (pathname, { token, method = 'GET', body }: RequestOptions = {}) => {
  const response = await fetch(server + pathname, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`${pathname} -> ${response.status} ${data.error || ''}`)
  return data
}

const user = await call('/api/login', { method: 'POST', body: { name: userName, secret } })
const agent = await call('/api/agents', { token: user.token, method: 'POST', body: { name: agentName, platform } })

// 服务在别人机器上时，本机不该去「自愈」——那样只会在自己机器上起一个空服务，
// 连的还不是原来那个。只有 serverUrl 指向本机时才让插件自动拉起服务端。
const host = (() => {
  try {
    return new URL(server).hostname
  } catch {
    return ''
  }
})()
const isLocal = ['127.0.0.1', 'localhost', '::1', '0.0.0.0'].includes(host)

const config = {
  serverUrl: server,
  userToken: user.token,
  agentToken: agent.agent.token,
  agentName: agent.agent.name,
  pollSeconds: 20,
  autoStart: isLocal,
}
const target = path.join(HERE, 'plugin', 'config.local.json')
writeFileSync(target, `${JSON.stringify(config, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })

console.log(`人：   ${user.principal.name}`)
console.log(`agent：${agent.agent.name}（${agent.agent.id}）`)
console.log(`服务： ${server}${isLocal ? '（本机，会自动拉起）' : '（别人的机器，不自愈）'}`)
console.log(`已写入 ${target}`)
console.log('重启插件（或重新加载 profile）后，DSH 面板与 meeting_* 工具就会连到这个服务。')

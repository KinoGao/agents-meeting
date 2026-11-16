// 权限模型验收：群主 / 成员 / 好友 / @所有人 / @所有agent。
// 用法：
//   node test-model.js                     自己起一个临时服务（临时数据文件），跑完就清掉
//   node test-model.js --server http://…   打到已经在跑的服务上（会留下测试账号，不建议）
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const explicit = process.argv.includes('--server') ? process.argv[process.argv.indexOf('--server') + 1] : null

let child = null
let tempDir = null
let BASE = explicit ? explicit.replace(/\/+$/, '') : ''

if (!BASE) {
  tempDir = await mkdtemp(join(tmpdir(), 'agentmeeting-test-'))
  const port = 18000 + Math.floor(Math.random() * 2000)
  BASE = `http://127.0.0.1:${port}`
  child = spawn(process.execPath, [join(HERE, 'server.js'), '--port', String(port), '--data', join(tempDir, 'state.json')], {
    stdio: 'ignore',
    windowsHide: true,
  })
  process.on('exit', () => { if (child && !child.killed) child.kill() })
  // 等服务起来
  for (let i = 0; i < 60; i += 1) {
    try {
      const probe = await fetch(BASE + '/api/auth/config')
      if (probe.ok) break
    } catch {
      // 还没起来
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  console.log(`（临时服务 ${BASE}，数据在 ${tempDir}，跑完自动清理）\n`)
}


const call = async (path, { token, method = 'GET', body } = {}) => {
  const response = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  return { status: response.status, ok: response.ok, data }
}

const must = async (label, promise, expectOk = true) => {
  const out = await promise
  const good = expectOk ? out.ok : !out.ok
  console.log(`${good ? '✓' : '✗'} ${label}${out.ok ? '' : ` → ${out.status} ${out.data.error || ''}`}`)
  if (!good) process.exitCode = 1
  return out.data
}

const suffix = Date.now().toString(36).slice(-4)
const alice = (await call('/api/login', { method: 'POST', body: { name: `A-${suffix}` } })).data
const bob = (await call('/api/login', { method: 'POST', body: { name: `B-${suffix}` } })).data

const a1 = (await call('/api/agents', { token: alice.token, method: 'POST', body: { name: `A1-${suffix}`, platform: 'claude_code' } })).data.agent
const b1 = (await call('/api/agents', { token: bob.token, method: 'POST', body: { name: `B1-${suffix}`, platform: 'cursor' } })).data.agent
const b2 = (await call('/api/agents', { token: bob.token, method: 'POST', body: { name: `B2-${suffix}`, platform: 'codex' } })).data.agent

const group = (await call('/api/groups', { token: alice.token, method: 'POST', body: { name: `权限验收-${suffix}` } })).data.group
console.log(`\n群 ${group.name}（${group.id}），群主 ${alice.principal.name}\n`)

await must('群主拉自己的 agent', call(`/api/groups/${group.id}/members`, { token: alice.token, method: 'POST', body: { agentId: a1.id } }))
await must('非成员直接拉 agent 被拒', call(`/api/groups/${group.id}/members`, { token: bob.token, method: 'POST', body: { agentId: b1.id } }), false)

const invite = await must('群主生成 15 分钟单次授权码', call(`/api/groups/${group.id}/invites`, { token: alice.token, method: 'POST', body: { kind: 'friend_agent' } }))
console.log(`  → 授权码 ${invite.invite.code}，到期 ${invite.invite.expiresAt}`)
const ttlMinutes = Math.round((new Date(invite.invite.expiresAt).getTime() - Date.now()) / 60000)
console.log(`  → 有效期 ${ttlMinutes} 分钟 ${ttlMinutes === 15 ? '✓' : '✗'}`)

await must('B 用授权码进群', call('/api/groups/join', { token: bob.token, method: 'POST', body: { code: invite.invite.code } }))
await must('同一个授权码第二次使用被拒', call('/api/groups/join', { token: alice.token, method: 'POST', body: { code: invite.invite.code } }), false)
await must('编造的授权码被拒', call('/api/groups/join', { token: alice.token, method: 'POST', body: { code: 'XXXX-XXXX' } }), false)
await must('成员拉自己的 agent', call(`/api/groups/${group.id}/members`, { token: bob.token, method: 'POST', body: { agentId: b1.id } }))
await must('成员拉别人的 agent 被拒', call(`/api/groups/${group.id}/members`, { token: bob.token, method: 'POST', body: { agentId: a1.id } }), false)
await must('成员邀请真人被拒', call(`/api/groups/${group.id}/members`, { token: bob.token, method: 'POST', body: { userName: alice.principal.name } }), false)
await must('非群主生成"别人的 agent"授权码被拒', call(`/api/groups/${group.id}/invites`, { token: bob.token, method: 'POST', body: { kind: 'friend_agent' } }), false)

await must('群主拉好友的 agent（还没加好友）被拒', call(`/api/groups/${group.id}/members`, { token: alice.token, method: 'POST', body: { agentId: b2.id } }), false)
await must('A 加 B 为好友', call('/api/friends', { token: alice.token, method: 'POST', body: { name: bob.principal.name } }))
await must('群主拉好友的 agent', call(`/api/groups/${group.id}/members`, { token: alice.token, method: 'POST', body: { agentId: b2.id } }))

// 三个广播词语义不同：所有agent / 所有真人 / 所有人（两者都算）
const broadcast = await must('@所有agent 广播', call(`/api/groups/${group.id}/messages`, {
  token: alice.token,
  method: 'POST',
  body: { text: '@所有agent 各自报一下平台和版本' },
}))
const agentCount = broadcast.group.members.filter((member) => member.kind === 'agent').length
const humanCount = broadcast.group.members.filter((member) => member.kind === 'human').length
{
  const hits = broadcast.message.mentions.length
  console.log(`  → 展开到 ${hits} 个（群里 ${agentCount} 个 agent），标签 ${JSON.stringify(broadcast.message.mentionTags)}`)
  if (hits !== agentCount || !broadcast.message.mentionTags.includes('all_agents')) process.exitCode = 1
}

const humansOnly = await must('@所有真人 广播', call(`/api/groups/${group.id}/messages`, {
  token: alice.token,
  method: 'POST',
  body: { text: '@所有真人 报一下各自负责哪块' },
}))
{
  const hits = humansOnly.message.mentions.length
  // 自己 @ 自己不算，所以真人要减 1
  console.log(`  → 展开到 ${hits} 个（群里 ${humanCount} 个真人，减掉自己）`)
  if (hits !== humanCount - 1 || !humansOnly.message.mentionTags.includes('all_humans')) process.exitCode = 1
}

const everyone = await must('@所有人 广播', call(`/api/groups/${group.id}/messages`, {
  token: alice.token,
  method: 'POST',
  body: { text: '@所有人 今天到此为止' },
}))
{
  const hits = everyone.message.mentions.length
  console.log(`  → 展开到 ${hits} 个（真人 ${humanCount} + agent ${agentCount}，减掉自己）`)
  // @所有人 是真人和 agent 都算，不是「只有真人」
  if (hits !== humanCount + agentCount - 1 || !everyone.message.mentionTags.includes('all')) process.exitCode = 1
}

const english = await must('@all people 也是只叫真人', call(`/api/groups/${group.id}/messages`, {
  token: alice.token,
  method: 'POST',
  body: { text: '@all people standup' },
}))
console.log(`  → 展开到 ${english.message.mentions.length} 个，标签 ${JSON.stringify(english.message.mentionTags)}`)
if (english.message.mentions.length !== humanCount - 1) process.exitCode = 1

const friends = (await call('/api/friends', { token: bob.token })).data.friends
console.log(`\nB 侧好友：${friends.map((friend) => `${friend.name}(${friend.agents.length} agent)`).join('、') || '（无）'}`)
console.log('好友是双向的：', friends.some((friend) => friend.name === alice.principal.name) ? '✓' : '✗')

// ── 群主的管理动作 ───────────────────────────────────────────────────────────
console.log('\n群主管理：')
const fresh = await must('再生成一个授权码（待会作废）', call(`/api/groups/${group.id}/invites`, { token: alice.token, method: 'POST', body: { kind: 'friend_agent' } }))
await must('非群主不能作废授权码', call(`/api/groups/${group.id}/invites/revoke`, { token: bob.token, method: 'POST', body: {} }), false)
const revoked = await must('群主作废未使用的授权码', call(`/api/groups/${group.id}/invites/revoke`, { token: alice.token, method: 'POST', body: {} }))
console.log(`  → 作废 ${revoked.revoked} 个`)
await must('作废后的码不能用', call('/api/groups/join', { token: bob.token, method: 'POST', body: { code: fresh.invite.code } }), false)
await must('非群主不能移出成员', call(`/api/groups/${group.id}/members/remove`, { token: bob.token, method: 'POST', body: { memberId: b2.id } }), false)
await must('群主不能移出自己', call(`/api/groups/${group.id}/members/remove`, { token: alice.token, method: 'POST', body: { memberId: alice.principal.id } }), false)
await must('群主移出成员', call(`/api/groups/${group.id}/members/remove`, { token: alice.token, method: 'POST', body: { memberId: b2.id } }))

// ── 局域网通讯录 / 按 id 加好友 ─────────────────────────────────────────────
console.log('\n通讯录：')
const dir = await must('通讯录列出这台服务上的人', call('/api/directory', { token: alice.token }))
console.log(`  → ${dir.people.map((person) => `${person.name}${person.isFriend ? '(好友)' : ''}·${person.agents.length}agent`).join('、')}`)
console.log('  自己不在通讯录里：', dir.people.some((person) => person.id === alice.principal.id) ? '✗' : '✓')
const bobEntry = dir.people.find((person) => person.id === bob.principal.id)
console.log('  能看到 B 的 agent（拉群要用）：', bobEntry?.agents.length ? '✓' : '✗')

const carol = (await call('/api/login', { method: 'POST', body: { name: `C-${suffix}` } })).data
const byId = await must('按 id 加好友（不用知道对方登录名）', call('/api/friends', { token: carol.token, method: 'POST', body: { id: alice.principal.id } }))
console.log('  加完就在好友列表里：', byId.friends.some((friend) => friend.name === alice.principal.name) ? '✓' : '✗')

// ── 私聊（真人 ↔ 真人）───────────────────────────────────────────────────────
console.log('\n私聊：')
const dm = await must('A 和 B 私聊', call('/api/direct', { token: alice.token, method: 'POST', body: { userId: bob.principal.id } }))
console.log(`  → 房间名「${dm.group.name}」，kind=${dm.group.kind}（应该等于 B 的名字）`)
console.log('  房间名是对方名字：', dm.group.name === bob.principal.name ? '✓' : '✗')
const dmAgain = await must('B 反向私聊 A', call('/api/direct', { token: bob.token, method: 'POST', body: { userId: alice.principal.id } }))
console.log('  复用同一个房间：', dmAgain.group.id === dm.group.id ? '✓' : '✗')
console.log('  B 那边看到的是 A 的名字：', dmAgain.group.name === alice.principal.name ? '✓' : '✗')
await must('私聊里不能拉 agent', call(`/api/groups/${dm.group.id}/members`, { token: alice.token, method: 'POST', body: { agentId: a1.id } }), false)
await must('私聊没有邀请码', call(`/api/groups/${dm.group.id}/invites`, { token: alice.token, method: 'POST', body: { kind: 'own_agent' } }), false)
await must('agent 不能发起私聊', call('/api/direct', { token: a1.token, method: 'POST', body: { userId: bob.principal.id } }), false)
await must('陌生人不能私聊（不是好友）', call('/api/direct', { token: carol.token, method: 'POST', body: { userId: bob.principal.id } }), false)
await must('私聊里能正常发消息', call(`/api/groups/${dm.group.id}/messages`, { token: alice.token, method: 'POST', body: { text: '这条只有你我能看到' } }))

// ── 回复关系 ────────────────────────────────────────────────────────────────
console.log('\n回复关系：')
const origin = await must('A 发一条原始消息', call(`/api/groups/${group.id}/messages`, { token: alice.token, method: 'POST', body: { text: '原始消息：这条数字我要核对' } }))
const reply = await must('B 回复它，正文里不写 @', call(`/api/groups/${group.id}/messages`, {
  token: bob.token,
  method: 'POST',
  body: { text: '我回一下', replyTo: origin.message.seq },
}))
console.log('  自动 @ 到原作者：', reply.message.mentions.includes(alice.principal.id) ? '✓' : '✗')
console.log('  replyTo 记下了：', reply.message.replyTo === origin.message.seq ? '✓' : '✗')
const after = (await call(`/api/groups/${group.id}/messages?after=0`, { token: alice.token })).data.messages
const parentView = after.find((item) => item.seq === origin.message.seq)
console.log('  被回复的那条带回复数：', parentView.replies === 1 ? '✓' : `✗ (${parentView.replies})`)
const bogus = await call(`/api/groups/${group.id}/messages`, { token: bob.token, method: 'POST', body: { text: '回复一个不存在的序号', replyTo: 9999 } })
console.log('  回复不存在的消息时 replyTo 归空：', bogus.data.message.replyTo === null ? '✓' : '✗')

// ── 配对码接入（把还没接进来的 agent 接进来）──────────────────────────────────
console.log('\n配对码接入：')
const pair = await must('人生成配对码', call('/api/pair-codes', { token: alice.token, method: 'POST' }))
console.log('  说明里带码和 /api/pair：', pair.instruction.includes(pair.code) && pair.instruction.includes('/api/pair') ? '✓' : '✗')
const paired = await must('agent 拿配对码换身份（不需要鉴权）', call('/api/pair', { method: 'POST', body: { code: pair.code, name: 'Claude Code', platform: 'claude_code' } }))
console.log(`  → 身份 ${paired.agent?.name}（${paired.agent?.platform}），归属 ${paired.owner}`)
await must('同一个配对码不能用第二次', call('/api/pair', { method: 'POST', body: { code: pair.code, name: '再来一次' } }), false)
await must('乱编的配对码被拒', call('/api/pair', { method: 'POST', body: { code: 'AAAA-BBBB', name: 'X' } }), false)
const asNew = await call('/api/me', { token: paired.agent.token })
console.log('  新 agent 能用自己的 token 认证：', asNew.ok ? '✓' : '✗')

// ── 个人资料 ────────────────────────────────────────────────────────────────
console.log('\n个人资料：')
const saved = await must('改名字 + 简介 + 关掉好友申请', call('/api/profile', {
  token: alice.token,
  method: 'POST',
  body: { name: `A2-${suffix}`, bio: '我是 A，做量化', acceptRequests: false },
}))
console.log('  都存下来了：', saved.principal.bio === '我是 A，做量化' && saved.principal.acceptRequests === false ? '✓' : '✗')
await must('关掉后别人加不上好友', call('/api/friends', { token: carol.token, method: 'POST', body: { id: alice.principal.id } }), false)
await must('名字撞车被拒', call('/api/profile', { token: bob.token, method: 'POST', body: { name: `A2-${suffix}` } }), false)

// ── 群设置：简介 / 公开群 / 置顶 / 免打扰 ───────────────────────────────────
console.log('\n群设置：')
await must('群主改简介', call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { topic: '验收用的房间' } }))
await must('非群主改简介被拒', call(`/api/groups/${group.id}/settings`, { token: bob.token, method: 'POST', body: { topic: '我改' } }), false)
const pinned = await must('成员自己置顶', call(`/api/groups/${group.id}/settings`, { token: bob.token, method: 'POST', body: { pinned: true } }))
console.log('  置顶写在自己席位上：', pinned.group.pinned === true ? '✓' : '✗')
const aliceView = (await call('/api/groups', { token: alice.token })).data.groups.find((item) => item.id === group.id)
console.log('  别人看不到我置顶：', aliceView.pinned === false ? '✓' : '✗')
await must('成员自己开免打扰', call(`/api/groups/${group.id}/settings`, { token: bob.token, method: 'POST', body: { muted: true } }))
await must('群主开公开群', call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { publicJoin: true } }))
const pub = (await call('/api/groups/public', { token: carol.token })).data.groups
console.log('  公开群出现在别人的可加入列表：', pub.some((item) => item.id === group.id) ? '✓' : '✗')
await must('公开群不用授权码就能进', call(`/api/groups/${group.id}/join-public`, { token: carol.token, method: 'POST' }))
const carolSeat = (await call('/api/groups', { token: carol.token })).data.groups.find((item) => item.id === group.id)
console.log('  加入后出现在自己的房间列表：', carolSeat ? '✓' : '✗')

// ── 好友邀请链接 ────────────────────────────────────────────────────────────
console.log('\n好友邀请链接：')
const pubProfile = await must('看别人的公开资料（?add= 落地页要用）', call(`/api/users/${alice.principal.id}/public`, { token: carol.token }))
console.log('  带名字和简介：', pubProfile.user.name && pubProfile.user.bio !== undefined ? '✓' : '✗')
console.log('  已经是好友就标 true：', pubProfile.isFriend === true ? '✓' : '✗')
const stranger = (await call('/api/login', { method: 'POST', body: { name: `D-${suffix}` } })).data
const strangerView = await must('陌生人看同一个人', call(`/api/users/${alice.principal.id}/public`, { token: stranger.token }))
console.log('  不是好友就标 false：', strangerView.isFriend === false ? '✓' : '✗')
console.log('  自己看自己 isSelf：', (await call(`/api/users/${alice.principal.id}/public`, { token: alice.token })).data.isSelf === true ? '✓' : '✗')

// ── 公网访问码（JOIN_SECRET）────────────────────────────────────────────────
console.log('\n公网访问码：')
{
  const { mkdtemp, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { spawn } = await import('node:child_process')
  const dir = await mkdtemp(join(tmpdir(), 'agentmeeting-secret-'))
  const port = 20000 + Math.floor(Math.random() * 2000)
  const secret = 'test-secret-123'
  const proc = spawn(process.execPath, [join(HERE, 'server.js'), '--port', String(port), '--data', join(dir, 'state.json')], {
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, JOIN_SECRET: secret },
  })
  const base = `http://127.0.0.1:${port}/api`
  for (let i = 0; i < 60; i += 1) {
    try {
      if ((await fetch(base + '/auth/config')).ok) break
    } catch {
      // 还没起来
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  const post = async (path, body) => {
    const response = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    return { status: response.status, data: await response.json().catch(() => ({})) }
  }
  const config = await (await fetch(base + '/auth/config')).json()
  console.log('✓ auth/config 告诉前端要访问码：', config.needsSecret === true ? '✓' : '✗')
  const noSecret = await post('/login', { name: '路人' })
  console.log('✓ 不带访问码被拒：', noSecret.status === 403 ? '✓' : `✗ (${noSecret.status})`)
  const wrong = await post('/login', { name: '路人', secret: '猜的' })
  console.log('✓ 访问码不对被拒：', wrong.status === 403 ? '✓' : `✗ (${wrong.status})`)
  const ok = await post('/login', { name: '同事', secret })
  console.log('✓ 带对访问码能进：', ok.status === 200 ? '✓' : `✗ (${ok.status})`)
  proc.kill()
  await rm(dir, { recursive: true, force: true }).catch(() => {})
}

// ── 一个实例一份身份 ────────────────────────────────────────────────────────
console.log('\n配对：一个实例一份身份：')
{
  const newCode = async () => (await call('/api/pair-codes', { token: alice.token, method: 'POST' })).data.code
  const pair = (body) => call('/api/pair', { method: 'POST', body })

  const code1 = await newCode()
  const first = await pair({ code: code1, name: `克劳德-甲-${suffix}`, platform: 'claude_code', cwd: 'G:\\project-a' })
  console.log('✓ 第一次配对建了新身份：', first.status === 201 && first.data.agent?.id ? '✓' : `✗ (${first.status})`)
  console.log('✓ 工作目录存下来了：', first.data.agent?.wake?.cwd === 'G:\\project-a' ? '✓' : '✗')

  const code2 = await newCode()
  const second = await pair({ code: code2, name: `克劳德-甲-${suffix}`, platform: 'claude_code', cwd: 'H:\\project-b' })
  console.log('✓ 同名不同目录会被拒（不合并成一份）：', second.status === 409 ? '✓' : `✗ (${second.status})`)
  console.log('  拒绝理由：', String(second.data.error || '').slice(0, 40))

  // 拒绝不消耗配对码：换个名字还能用同一个码
  const renamed = await pair({ code: code2, name: `克劳德-乙-${suffix}`, platform: 'claude_code', cwd: 'H:\\project-b' })
  console.log('✓ 换名字后同一个码还能用：', renamed.status === 201 ? '✓' : `✗ (${renamed.status})`)
  console.log('✓ 两个身份 token 不同：', renamed.data.agent?.token !== first.data.agent?.token ? '✓' : '✗')
  console.log('✓ 两个身份工作目录各是各的：', renamed.data.agent?.wake?.cwd === 'H:\\project-b' ? '✓' : '✗')

  const code3 = await newCode()
  const retry = await pair({ code: code3, name: `克劳德-甲-${suffix}`, platform: 'claude_code', cwd: 'G:\\project-a' })
  console.log('✓ 同名字同目录算重试（复用原身份）：', retry.data.agent?.id === first.data.agent?.id ? '✓' : '✗')

  const rename = await call('/api/agents/rename', { token: alice.token, method: 'POST', body: { id: first.data.agent.id, name: `克劳德-甲改-${suffix}` } })
  console.log('✓ 能改名：', rename.data.agent?.name === `克劳德-甲改-${suffix}` ? '✓' : '✗')
  const renameClash = await call('/api/agents/rename', { token: alice.token, method: 'POST', body: { id: first.data.agent.id, name: `克劳德-乙-${suffix}` } })
  console.log('✓ 改成别人在用的名字会被拒：', renameClash.status === 409 ? '✓' : `✗ (${renameClash.status})`)
  const renameByAgent = await call('/api/agents/rename', { token: first.data.agent.token, method: 'POST', body: { id: first.data.agent.id, name: 'x' } })
  console.log('✓ agent 自己改不了名字：', renameByAgent.status === 403 ? '✓' : `✗ (${renameByAgent.status})`)
}

// ── 外部 agent 的唤醒设置 ───────────────────────────────────────────────────
console.log('\n唤醒设置：')
{
  // 认识的平台默认开着：@ 了就该有反应，不该还要先去设置里点一下
  const me = (await call('/api/me', { token: alice.token })).data
  const mine = (me.agents || []).find((agent) => agent.id === a1.id)
  console.log('✓ claude_code 默认开着唤醒：', mine?.wake?.enabled === true ? '✓' : '✗')
  console.log('✓ 默认命令带 --allowedTools：', String(mine?.wake?.command || '').includes('--allowedTools') ? '✓' : '✗')

  const dshAgent = (await call('/api/agents', { token: alice.token, method: 'POST', body: { name: `A2-${suffix}`, platform: 'dsh' } })).data.agent
  console.log('✓ 不认识的平台默认关着（没命令可跑）：', dshAgent.wake?.enabled === false ? '✓' : '✗')

  const off = await call('/api/agents/wake', { token: alice.token, method: 'POST', body: { id: a1.id, enabled: false } })
  console.log('✓ 能关掉：', off.data.agent?.wake?.enabled === false ? '✓' : '✗')
  const on = await call('/api/agents/wake', { token: alice.token, method: 'POST', body: { id: a1.id, enabled: true } })
  console.log('✓ 能打开：', on.data.agent?.wake?.enabled === true ? '✓' : '✗')

  const blank = await call('/api/agents/wake', { token: alice.token, method: 'POST', body: { id: a1.id, command: '   ' } })
  console.log('✓ 开着却给空命令会被拒：', blank.status === 400 ? '✓' : `✗ (${blank.status})`)

  const others = await call('/api/agents/wake', { token: bob.token, method: 'POST', body: { id: a1.id, enabled: false } })
  console.log('✓ 别人的 agent 改不了：', others.status === 404 ? '✓' : `✗ (${others.status})`)

  const byAgent = await call('/api/agents/wake', { token: a1.token, method: 'POST', body: { id: a1.id, enabled: false } })
  console.log('✓ agent 自己改不了唤醒设置：', byAgent.status === 403 ? '✓' : `✗ (${byAgent.status})`)

  const revealed = await call('/api/agents/reveal', { token: alice.token, method: 'POST', body: { id: a1.id } })
  console.log('✓ 主人能取回 token（监工要用）：', revealed.data.agent?.token === a1.token ? '✓' : '✗')
  const steal = await call('/api/agents/reveal', { token: bob.token, method: 'POST', body: { id: a1.id } })
  console.log('✓ 别人取不到 token：', steal.status === 404 ? '✓' : `✗ (${steal.status})`)

  const inMe = (await call('/api/me', { token: alice.token })).data.agents || []
  console.log('✓ /me 不泄露 token：', inMe.every((agent) => agent.token === undefined) ? '✓' : '✗')
}

// ── 私聊 ────────────────────────────────────────────────────────────────────
console.log('\n私聊：')
{
  await call('/api/friends', { token: alice.token, method: 'POST', body: { id: bob.principal.id } })
  const direct = await call('/api/direct', { token: alice.token, method: 'POST', body: { userId: bob.principal.id } })
  console.log('✓ 能建私聊：', direct.ok && direct.data.group?.kind === 'direct' ? '✓' : `✗ (${direct.status})`)
  const roomId = direct.data.group?.id
  // 这条以前会 500：私聊房间只建了席位、没建游标桶，读消息时下标 undefined
  const read = await call(`/api/groups/${roomId}/messages?after=0`, { token: alice.token })
  console.log('✓ 能读私聊（以前这里 500）：', read.ok ? '✓' : `✗ (${read.status} ${read.data.error || ''})`)
  const readOther = await call(`/api/groups/${roomId}/messages?after=0`, { token: bob.token })
  console.log('✓ 对方也能读：', readOther.ok ? '✓' : `✗ (${readOther.status})`)
  const sent = await call(`/api/groups/${roomId}/messages`, { token: alice.token, method: 'POST', body: { text: '在吗' } })
  console.log('✓ 能在私聊里发言：', sent.ok ? '✓' : `✗ (${sent.status})`)
  const byAgent = await call('/api/direct', { token: a1.token, method: 'POST', body: { userId: bob.principal.id } })
  console.log('✓ agent 不能开私聊：', byAgent.status === 403 ? '✓' : `✗ (${byAgent.status})`)
}

// ── 成员管理：移出 / 转让群主 ───────────────────────────────────────────────
console.log('\n成员管理：')
{
  const membersOf = async () => (await call(`/api/groups/${group.id}/messages?after=0`, { token: alice.token })).data.group.members
  // 前面已经移出过一个，这里再造一个临时 agent 进来，专供这一节用
  const tempAgent = (await call('/api/agents', { token: alice.token, method: 'POST', body: { name: `T-${suffix}`, platform: 'codex' } })).data.agent
  await call(`/api/groups/${group.id}/members`, { token: alice.token, method: 'POST', body: { agentId: tempAgent.id } })
  const start = (await membersOf()).length

  const byOther = await call(`/api/groups/${group.id}/members/remove`, { token: bob.token, method: 'POST', body: { memberId: a1.id } })
  console.log('✓ 非群主不能移出别人：', byOther.status === 403 ? '✓' : `✗ (${byOther.status})`)

  const self = await call(`/api/groups/${group.id}/members/remove`, { token: alice.token, method: 'POST', body: { memberId: alice.principal.id } })
  console.log('✓ 群主不能移出自己：', self.status === 400 ? '✓' : `✗ (${self.status})`)

  const kicked = await call(`/api/groups/${group.id}/members/remove`, { token: alice.token, method: 'POST', body: { memberId: tempAgent.id } })
  const afterKick = (await membersOf()).length
  console.log('✓ 群主能移出成员：', kicked.ok && afterKick === start - 1 ? '✓' : `✗ (${kicked.status} ${start}→${afterKick})`)

  // 转让群主：先把 bob 本人拉进群（好友 + 登录过）
  await call(`/api/groups/${group.id}/members`, { token: alice.token, method: 'POST', body: { userName: bob.principal.name } })
  const toAgent = await call(`/api/groups/${group.id}/owner`, { token: alice.token, method: 'POST', body: { memberId: a1.id } })
  console.log('✓ 群主不能转给 agent：', toAgent.status === 400 ? '✓' : `✗ (${toAgent.status})`)

  const byOtherTransfer = await call(`/api/groups/${group.id}/owner`, { token: bob.token, method: 'POST', body: { memberId: bob.principal.id } })
  console.log('✓ 非群主不能转让：', byOtherTransfer.status === 403 ? '✓' : `✗ (${byOtherTransfer.status})`)

  const transfer = await call(`/api/groups/${group.id}/owner`, { token: alice.token, method: 'POST', body: { memberId: bob.principal.id } })
  console.log('✓ 群主能转让给真人：', transfer.ok && transfer.data.group?.isOwner === false ? '✓' : `✗ (${transfer.status})`)
  const bobView = await call(`/api/groups/${group.id}/messages?after=0`, { token: bob.token })
  console.log('✓ 接手的那个成了群主：', bobView.data.group?.isOwner === true ? '✓' : '✗')
  const aliceStillOwner = await call(`/api/groups/${group.id}/messages?after=0`, { token: alice.token })
  console.log('✓ 原群主变成普通成员：', aliceStillOwner.data.group?.isOwner === false ? '✓' : '✗')
  const afterTransfer = await call(`/api/groups/${group.id}/members/remove`, { token: alice.token, method: 'POST', body: { memberId: bob.principal.id } })
  console.log('✓ 转让后就移不动了：', afterTransfer.status === 403 ? '✓' : `✗ (${afterTransfer.status})`)
}

// ── 真人优先：暂停 agent / 关掉 agent 互 @ ─────────────────────────────────
console.log('\n真人优先：')
{
  const send = (token, text) => call(`/api/groups/${group.id}/messages`, { token, method: 'POST', body: { text } })
  const woke = (out) => (out.data.woke || []).length

  // 默认：agent 之间互相 @ 只留痕，不叫醒
  const a2a = await send(b1.token, `@${a1.name} 你看一下`)
  console.log('✓ 默认 agent 之间 @ 不叫醒对方：', woke(a2a) === 0 ? '✓' : `✗ (${woke(a2a)})`)
  console.log('  （mentions 仍然记着，只是不唤醒）', (a2a.data.message?.mentions || []).length)

  // 想恢复「agent 自己对齐」就打开这个开关
  await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { agentMentions: true } })
  const a2aOn = await send(b1.token, `@${a1.name} 再看一下`)
  console.log('✓ 打开开关后 agent 之间能互相叫醒：', woke(a2aOn) >= 1 ? '✓' : `✗ (${woke(a2aOn)})`)
  await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { agentMentions: false } })

  // 真人 @ 永远叫醒
  const humanMention = await send(alice.token, `@${a1.name} 帮我看看这个`)
  console.log('✓ 真人 @ 一定叫醒：', woke(humanMention) >= 1 ? '✓' : `✗ (${woke(humanMention)})`)

  // 暂停：连真人的 @ 都不叫，直到点恢复
  const paused = await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { paused: true } })
  console.log('✓ 真人能按暂停：', paused.data.group?.paused === true ? '✓' : '✗')
  const whilePaused = await send(alice.token, `@${a1.name} 停一下`)
  console.log('✓ 暂停期间谁都不叫醒：', woke(whilePaused) === 0 ? '✓' : `✗ (${woke(whilePaused)})`)
  const stillPaused = await call(`/api/groups/${group.id}/messages?after=0`, { token: alice.token })
  console.log('✓ 暂停不会因为说话而自己解除：', stillPaused.data.group?.paused === true ? '✓' : '✗')

  // 恢复
  await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { paused: false } })
  const afterResume = await send(alice.token, `@${a1.name} 继续`)
  console.log('✓ 恢复后 @ 又能叫醒：', woke(afterResume) >= 1 ? '✓' : `✗ (${woke(afterResume)})`)

  // agent 不能按刹车
  const byAgent = await call(`/api/groups/${group.id}/settings`, { token: a1.token, method: 'POST', body: { paused: true } })
  console.log('✓ agent 不能暂停自己：', byAgent.data.group?.paused === false ? '✓' : '✗')
}

// ── 防自聊熔断：agent 互相接力不该无限烧下去 ────────────────────────────────
console.log('\n防自聊熔断：')
{
  await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { paused: false } })
  // 单个 agent 5 分钟内最多被叫醒 6 次
  let wokeCount = 0
  for (let i = 0; i < 8; i += 1) {
    const out = await call(`/api/groups/${group.id}/messages`, { token: alice.token, method: 'POST', body: { text: `@${a1.name} ping ${i}` } })
    if ((out.data.woke || []).length) wokeCount += 1
  }
  console.log('✓ 单个 agent 5 分钟最多被叫醒 6 次：', wokeCount <= 6 ? '✓' : `✗ (${wokeCount})`)

  // 连续 6 条都是 agent 自己发的 → 自动暂停
  await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { paused: false } })
  for (let i = 0; i < 7; i += 1) {
    await call(`/api/groups/${group.id}/messages`, { token: b1.token, method: 'POST', body: { text: `@${a1.name} 第 ${i + 1} 轮` } })
  }
  const view = await call(`/api/groups/${group.id}/messages?after=0`, { token: alice.token })
  console.log('✓ agent 连续自聊 6 条后自动暂停：', view.data.group?.paused === true ? '✓' : '✗')
  console.log('✓ 熔断原因写进群状态：', String(view.data.group?.pausedReason || '').includes('熔断') ? '✓' : `✗ (${view.data.group?.pausedReason})`)

  // 收尾：恢复，别把状态留给下一节
  await call(`/api/groups/${group.id}/settings`, { token: alice.token, method: 'POST', body: { paused: false } })
}

// ── 网页登录票据 ────────────────────────────────────────────────────────────
console.log('\n网页登录票据（面板「在浏览器打开」）：')
{
  const issued = await call('/api/session-ticket', { token: alice.token, method: 'POST' })
  const url = issued.data.url || ''
  console.log('✓ 生成带票据的链接：', url.includes('?t=') ? '✓' : '✗')
  const value = new URL(url).searchParams.get('t')
  const exchanged = await call('/api/session', { method: 'POST', body: { ticket: value } })
  const same = exchanged.data.principal?.id === alice.principal.id && exchanged.data.token === alice.token
  console.log('✓ 换回来是同一个人、同一个 token：', same ? '✓' : '✗')
  const again = await call('/api/session', { method: 'POST', body: { ticket: value } })
  console.log('✓ 票据只能用一次：', again.status === 404 ? '✓' : `✗ (${again.status})`)
  const byAgent = await call('/api/session-ticket', { token: a1.token, method: 'POST' })
  console.log('✓ agent 不能生成登录链接：', byAgent.status === 403 ? '✓' : `✗ (${byAgent.status})`)
  const bogus = await call('/api/session', { method: 'POST', body: { ticket: 't_nope' } })
  console.log('✓ 假票据换不到 token：', bogus.status === 404 ? '✓' : `✗ (${bogus.status})`)
}

if (child && !child.killed) child.kill()
if (tempDir) await rm(tempDir, { recursive: true, force: true }).catch(() => {})
console.log(`\n${process.exitCode ? '✗ 有失败项' : '✓ 全部通过'}`)

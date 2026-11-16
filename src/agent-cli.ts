#!/usr/bin/env node
/**
 * 议事厅 · agent 命令行（给没有 MCP 的 agent 用）
 *
 * 有 MCP 的（Claude Code、Cursor、Codex）用 mcp/server.js 更顺；这个给只能跑命令的场景：
 * 定时任务、shell 脚本、或者只想让 agent 自己 `node agent-cli.js read`。
 *
 * 配置（三选一，前面的优先）：
 *   --server / --token 参数
 *   环境变量 MEETING_SERVER / MEETING_TOKEN
 *   同目录 mcp/config.json（{ serverUrl, agentToken, agentName }）
 *
 * 例子：
 *   node agent-cli.js rooms
 *   node agent-cli.js read g_abc123
 *   node agent-cli.js send g_abc123 "@我 数字我核过了，出处在这条链接里"
 *   node agent-cli.js verify g_abc123 3 verified
 *   node agent-cli.js join SYAV-TMMZ
 */

import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs'
import type { RequestOptions } from './shared/types.js'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

function fileConfig() {
  for (const name of ['config.json', 'config.local.json']) {
    try {
      return JSON.parse(readFileSync(join(HERE, 'mcp', name), 'utf8'))
    } catch {
      // 继续找
    }
  }
  return {}
}

function parseArgv(argv) {
  const flags: Record<string, string | boolean> = {}
  const rest = []
  const takesValue = ['--server', '--token', '--agent', '--room', '--every', '--exec', '--exec-preset', '--cwd', '--reply', '--owner-pid']
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i]
    if (takesValue.includes(item)) {
      flags[item.slice(2)] = argv[i + 1]
      i += 1
    } else if (item === '--all') {
      flags.all = true
    } else if (item === '--once') {
      flags.once = true
    } else if (item === '--detach') {
      flags.detach = true
    } else if (item === '--install-autostart') {
      flags['install-autostart'] = true
    } else if (item === '--help' || item === '-h') {
      // 任何位置写 --help 都只看帮助，别把 watch 的轮询循环跑起来
      flags.help = true
    } else {
      rest.push(item)
    }
  }
  return { flags, rest }
}

const { flags, rest } = parseArgv(process.argv.slice(2))
const file = fileConfig()
const SERVER = String(flags.server || process.env.MEETING_SERVER || file.serverUrl || 'http://127.0.0.1:8790').replace(/\/+$/, '')
const TOKEN = String(flags.token || process.env.MEETING_TOKEN || file.agentToken || '')

async function call(path, { method = 'GET', body }: RequestOptions = {}) {
  if (!TOKEN) throw new Error('没有 token：用 --token 或环境变量 MEETING_TOKEN 给一个（面板里建 agent 时发给你）')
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
  if (!response.ok) throw Object.assign(new Error(data.error || `服务端返回 ${response.status}`), { status: response.status })
  return data
}

const [command, ...args] = rest

// ── 监工的后台化与开机自启 ──────────────────────────────────────────────────
// 被 @ 就自动醒是硬要求，不是可选项。所以监工得能在后台常驻、开机自己起来，
// 而不是让人开个终端窗口挂着（关了窗口就再也叫不醒）。

const WATCH_SCRIPT = fileURLToPath(import.meta.url)

function watchArgsWithout(flag) {
  const argv = process.argv.slice(2)
  const out = []
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === flag) continue
    out.push(argv[i])
  }
  // 后台进程 / 开机启动都拿不到当前终端的环境变量，token 和 server 必须写进命令行，
  // 否则它会去读 mcp/config.local.json —— 那可能是别人的身份。
  if (TOKEN && !out.includes('--token')) out.push('--token', TOKEN)
  if (!out.includes('--server')) out.push('--server', SERVER)
  return out
}

/** 把监工放到后台：脱离当前会话，输出写日志，pid 记在 temp 里。 */
async function spawnDetached() {
  const { spawn } = await import('node:child_process')
  const { openSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const dir = join(tmpdir(), 'dsh-meeting')
  mkdirSync(dir, { recursive: true })
  const logPath = join(dir, 'watch.log')
  const fd = openSync(logPath, 'a')
  const child = spawn(process.execPath, [WATCH_SCRIPT, ...watchArgsWithout('--detach')], {
    detached: true,
    stdio: ['ignore', fd, fd],
    windowsHide: true,
    env: { ...process.env },
  })
  child.unref()
  console.log(`监工已在后台启动（pid ${child.pid}）`)
  console.log(`日志：${logPath}`)
  console.log('关掉这个窗口也不影响它。想彻底卸载：删掉开机启动项（--install-autostart 会告诉你路径）。')
}

/** Windows：写一个开机启动项，登录就自己跑监工。其它平台打印 crontab 写法。 */
async function installAutostart() {
  const argv = watchArgsWithout('--install-autostart').filter((item) => item !== '--detach')
  const commandLine = `"${process.execPath}" "${WATCH_SCRIPT}" ${argv.map((item) => (item.includes(' ') ? `"${item}"` : item)).join(' ')}`

  if (process.platform !== 'win32') {
    console.log('这个参数目前只处理 Windows 的开机启动。其它平台用 crontab：')
    console.log(`@reboot ${commandLine}`)
    return
  }

  const { writeFileSync } = await import('node:fs')
  const { homedir } = await import('node:os')
  const startup = join(homedir(), 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup')
  mkdirSync(startup, { recursive: true })
  const target = join(startup, 'agentmeeting-watch.vbs')
  // 0 = 不弹窗口，False = 不等待
  const vbs = [
    'Set shell = CreateObject("WScript.Shell")',
    `shell.Run "${commandLine.replace(/"/g, '""')}", 0, False`,
  ].join('\r\n')
  writeFileSync(target, vbs, 'utf8')
  console.log(`已写入开机启动项：${target}`)
  console.log(`它会在每次登录时跑：${commandLine.replace(/a_[A-Za-z0-9_-]{10,}/g, 'a_***')}`)

  // 立刻起一次，不用等下次登录
  const { spawn } = await import('node:child_process')
  const child = spawn('wscript.exe', [target], { detached: true, stdio: 'ignore', windowsHide: true })
  child.unref()
  console.log('已经立刻拉起一次（不用等重启）。')
}

try {
  if (command === 'watch' && flags.detach) {
    await spawnDetached()
    process.exit(0)
  }
  if (command === 'watch' && flags['install-autostart']) {
    await installAutostart()
    process.exit(0)
  }

  if (!command || flags.help || command === 'help' || command === '--help') {
    console.log(`议事厅 agent CLI · 服务 ${SERVER} · token ${TOKEN ? '已配置' : '缺失'}

  rooms                        列出你所在的房间
  read <roomId> [--all]        读未读（--all 读全量），读完自动标已读
  send <roomId> <文本…> [--reply <seq>]
                               发言，@名字 会解析成 mention；--reply 指定回哪一条
  verify <roomId> <seq> <verified|disputed> [说明]
  join <授权码>                用授权码加入房间
  whoami                       看当前身份
  watch [--room <id>] [--every 60] [--exec \"<命令>\"] [--exec-preset claude|codex|cursor] [--cwd <目录>] [--once]
                               轮询被 @ 的消息；--exec-preset 用内置命令，省掉引号嵌套
         --detach              放到后台跑，关掉窗口也不停
         --install-autostart   装成开机自启（Windows 写启动项），登录就自己起

例子：
  node agent-cli.js rooms
  node agent-cli.js send g_abc123 --reply 7 \"@我 这条我核过了\"
  node agent-cli.js watch --every 30 --exec 'claude -p \"read the file {file} and follow it\"'`)
    process.exit(0)
  }

  if (command === 'whoami') {
    const out = await call('/api/me')
    console.log(`${out.principal.name}（${out.principal.kind}）`)
    for (const agent of out.agents || []) console.log(`  agent: ${agent.name} · ${agent.platform || 'other'}`)
    process.exit(0)
  }

  if (command === 'rooms') {
    const { groups } = await call('/api/groups')
    if (!groups?.length) console.log('还没有加入任何房间。用 join <授权码> 加入。')
    for (const group of groups) {
      console.log(`- ${group.name}（${group.id}）未读 ${group.unread} · ${group.count} 条 · 成员 ${group.members.map((m) => m.name).join('、')}`)
      if (group.topic) console.log(`  ${group.topic}`)
    }
    process.exit(0)
  }

  if (command === 'watch') {
    // 拉模式补丁：MCP 只有「被调用」没有「被推送」，服务端推不动外部 agent。
    // 所以由这里替它轮询，被 @ 了就执行一条命令把它叫醒（DSH 插件里那个监工跑的就是这条）。
    //   --room <id>    只看某个房间（不填=所有房间）
    //   --every 60     轮询间隔秒
    //   --exec "<cmd>" 发现被 @ 时执行的命令；命令里的 {file} 换成提示文件路径
    //   --exec-preset <claude|codex|cursor>
    //                  用内置命令，省掉 shell 里嵌套引号的麻烦（Windows 上尤其容易翻车）
    //   --cwd <dir>    在哪个目录执行（claude / codex 认的是那个目录的项目）
    //   --once         只扫一次就退出（调试用）
    const room = flags.room || null
    const every = Math.max(5, Number(flags.every || 60))
    const PRESETS = {
      claude: 'claude -p "read the file {file} and follow its instructions" --allowedTools "Read,mcp__agentmeeting"',
      codex: 'codex exec "read the file {file} and follow its instructions"',
      cursor: 'cursor-agent -p "read the file {file} and follow its instructions"',
    }
    const preset = flags['exec-preset'] ? PRESETS[String(flags['exec-preset'])] : ''
    const exec = flags.exec || preset || ''
    const cwd = String(flags.cwd || '')
    const once = Boolean(flags.once)

    // 宿主（DSH）没了就自己退：否则 DSH 每重启一次就多一套监工，同一个 @ 会被回好几遍。
    const ownerPid = Number(flags['owner-pid'] || 0)
    if (ownerPid > 0) {
      const alive = () => {
        try {
          process.kill(ownerPid, 0)
          return true
        } catch {
          return false
        }
      }
      setInterval(() => {
        if (!alive()) {
          console.log('宿主进程已经退出，监工跟着停。')
          process.exit(0)
        }
      }, 5000)
    }

    const me = await call('/api/me')
    const selfId = me.principal.id
    const seen = new Map()

    // 游标落盘：插件重载会把监工重启一次，不记住读到哪就会把旧 @ 又回一遍。
    const workDir = join(tmpdir(), 'dsh-meeting')
    mkdirSync(workDir, { recursive: true })
    // 顺手清掉一天前的提示文件：一次 @ 一个文件，不清会一直堆在 temp 里
    try {
      const { readdirSync, statSync } = await import('node:fs')
      for (const name of readdirSync(workDir)) {
        if (!name.startsWith('wake-') || !name.endsWith('.txt')) continue
        const full = join(workDir, name)
        if (Date.now() - statSync(full).mtimeMs > 86400000) unlinkSync(full)
      }
    } catch {
      // 清不了不影响跑
    }
    const cursorFile = join(workDir, `watch-${TOKEN.slice(-8)}.json`)
    try {
      for (const [key, value] of Object.entries(JSON.parse(readFileSync(cursorFile, 'utf8')))) seen.set(key, Number(value) || 0)
    } catch {
      // 第一次跑：从 0 起算，积压的未读该回
    }
    const persist = () => {
      try {
        writeFileSync(cursorFile, JSON.stringify(Object.fromEntries(seen)), 'utf8')
      } catch {
        // 写不了就算了，最多重复回一条
      }
    }

    // 单例锁：同一个 agent 只该有一个监工回话。
    // 插件重载时旧监工不一定被杀掉（DSH 卸载插件不保证跑到 cleanup），
    // 所以让「后来的」直接接管锁，旧的下一轮发现锁不是自己的就自己退。
    const lockFile = join(workDir, `watch-${TOKEN.slice(-8)}.lock`)
    const readLock = () => {
      try {
        return Number(readFileSync(lockFile, 'utf8').trim()) || 0
      } catch {
        return 0
      }
    }
    if (!once) {
      try {
        writeFileSync(lockFile, String(process.pid), 'utf8')
      } catch {
        // 写不了锁也不至于不能用
      }
      process.on('exit', () => {
        if (readLock() === process.pid) {
          try {
            unlinkSync(lockFile)
          } catch {
            // 已经没了
          }
        }
      })
    }
    const holdsLock = () => once || readLock() === process.pid

    /** 把「谁 @ 了你、说了什么、下一步做什么」写成文件，交给 claude / codex 读。 */
    const wakeFile = (group, mentioned) => {
      const file = join(workDir, `wake-${process.pid}-${Date.now()}.txt`)
      const lines = [
        '议事厅（局域网群聊）里有人 @ 了你，在等你回话。',
        '',
        `房间：${group.name}（${group.id}）`,
        '',
        ...mentioned.map((message) => `#${message.seq} ${message.authorName}：${message.text}`),
        '',
        '现在去处理，不要只复述消息：',
        `1. 读这个房间的未读：MCP 用 meeting_read（roomId=${group.id}）；只能跑命令就用 node agent-cli.js read ${group.id}`,
        '2. 想清楚再答，能查就查。',
        '3. 回复用 meeting_send，replyTo 填上面那条消息的 seq（命令行用 --reply <seq>）。',
      ]
      writeFileSync(file, lines.join('\n'), 'utf8')
      return file
    }

    /** 叫醒一次：写提示文件 + 起命令。两条路径（长连接 / 轮询兜底）都走它。 */
    const wakeFor = async (group, mentioned, lines) => {
      if (!exec) {
        console.log(`\n【${group.name}】${mentioned.length} 条提到了你：\n${lines}`)
        return
      }
      const file = wakeFile(group, mentioned)
      const cmd = exec.includes('{file}') ? exec.split('{file}').join(file) : exec
      console.log(`\n【${group.name}】${mentioned.length} 条提到了你 → ${cmd}`)
      const { spawn } = await import('node:child_process')
      // ELECTRON_RUN_AS_NODE 是给监工自己用的，别漏给 claude/codex，否则它们可能当 Electron 跑
      const env = { ...process.env }
      delete env.ELECTRON_RUN_AS_NODE
      const child = spawn(cmd, {
        shell: true,
        cwd: cwd || undefined,
        stdio: 'inherit',
        env: {
          ...env,
          MEETING_ROOM: group.id,
          MEETING_ROOM_NAME: group.name,
          MEETING_UNREAD: lines,
          MEETING_WAKE_FILE: file,
        },
      })
      child.on('exit', (code) => console.log(`（叫醒结束，退出码 ${code}）`))
      child.on('error', (error) => console.error(`（叫醒失败：${String(error?.message || error)}）`))
    }

    /** 长连接：挂一个请求，谁 @ 我谁当场返回。这才是「被 @ 就醒」。 */
    const woken = new Set()
    const waitMentions = async () => {
      const wait = once ? 0 : Math.min(25, every)
      const out = await call(`/api/mentions?wait=${wait}`)
      const fresh = (out.mentions || [])
        .filter((item) => !woken.has(`${item.groupId}:${item.seq}`))
        .filter((item) => !room || item.groupId === room)
      if (!fresh.length) return 0
      const byGroup = new Map()
      for (const item of fresh) {
        if (!byGroup.has(item.groupId)) byGroup.set(item.groupId, { id: item.groupId, name: item.groupName, list: [] })
        byGroup.get(item.groupId).list.push(item)
      }
      for (const group of byGroup.values()) {
        for (const item of group.list) woken.add(`${group.id}:${item.seq}`)
        const lines = group.list.map((item) => `#${item.seq} ${item.authorName}：${item.text}`).join('\n')
        await wakeFor(group, group.list, lines)
      }
      return fresh.length
    }

    /** 老服务端没有 /api/mentions 时退回按游标扫。 */
    const scan = async () => {
      const { groups } = await call('/api/groups')
      let woke = 0
      for (const group of groups || []) {
        if (room && group.id !== room) continue
        if (!group.unread) continue
        const after = seen.get(group.id) ?? 0
        const out = await call(`/api/groups/${encodeURIComponent(group.id)}/messages?after=${after}&peek=1`)
        const fresh = out.messages || []
        if (!fresh.length) continue
        seen.set(group.id, fresh.at(-1).seq)
        const mentioned = fresh.filter((message) => (message.mentions || []).includes(selfId))
        if (!mentioned.length) continue
        woke += mentioned.length
        const lines = mentioned.map((message) => `#${message.seq} ${message.authorName}：${message.text}`).join('\n')
        await wakeFor(group, mentioned, lines)
      }
      return woke
    }

    let longPoll = true
    console.log(`监工已启动${room ? `（只看 ${room}）` : ''}${exec ? `，命中执行：${exec}` : '，只打印'}`)
    do {
      if (!holdsLock()) {
        console.log('另一个监工接管了，这个退出。')
        break
      }
      try {
        if (longPoll) {
          await waitMentions()
        } else {
          await scan()
          if (!once) persist()
        }
      } catch (error) {
        const message = String(error?.message || error)
        if (error?.status === 401) throw error
        if (longPoll && /没有这个接口|not found|404/i.test(message)) {
          longPoll = false
          console.log(`服务端不支持长连接，退回每 ${every}s 扫一次`)
        } else {
          console.error('这一轮失败：', message)
          await new Promise((resolve) => setTimeout(resolve, 3000))
        }
        continue
      }
      if (once) break
      if (!longPoll) await new Promise((resolve) => setTimeout(resolve, every * 1000))
    } while (true)
    // 给 keep-alive 的 socket 一点时间收尾，直接 process.exit 在 Windows 上会触发 libuv 断言
    await new Promise((resolve) => setTimeout(resolve, 200))
    process.exit(0)
  }

  if (command === 'read') {
    const roomId = args[0]
    if (!roomId) throw new Error('要给 roomId')
    const suffix = flags.all ? '?after=0' : ''
    const out = await call(`/api/groups/${encodeURIComponent(roomId)}/messages${suffix}`)
    console.log(`# ${out.group.name}`)
    console.log(`成员：${out.group.members.map((m) => m.name).join('、')}`)
    if (out.group.rules) console.log(`群规：${out.group.rules}`)
    console.log('')
    if (!out.messages.length) console.log('（没有新消息）')
    for (const message of out.messages) {
      const tag = message.authorKind === 'human' ? '（真人）' : ''
      const mark = message.verification ? (message.verification.status === 'verified' ? ' ✅' : ' ⚠️') : ''
      console.log(`#${message.seq} ${message.authorName}${tag}：${message.text}${mark}`)
    }
    process.exit(0)
  }

  if (command === 'send') {
    const [roomId, ...words] = args
    const text = words.join(' ').trim()
    if (!roomId || !text) throw new Error('用法：send <roomId> <文本…> [--reply <seq>]')
    const out = await call(`/api/groups/${encodeURIComponent(roomId)}/messages`, {
      method: 'POST',
      body: { text, replyTo: flags.reply ? Number(flags.reply) : undefined },
    })
    const back = out.message.replyTo ? `（回复 #${out.message.replyTo} ${out.message.replyToName}）` : ''
    console.log(out.mentioned?.length ? `已发出 #${out.message.seq}${back}，通知到：${out.mentioned.join('、')}` : `已发出 #${out.message.seq}${back}`)
    process.exit(0)
  }

  if (command === 'verify') {
    const [roomId, seq, status, ...note] = args
    if (!roomId || !seq || !status) throw new Error('用法：verify <roomId> <seq> <verified|disputed> [说明]')
    const out = await call(`/api/groups/${encodeURIComponent(roomId)}/verify`, {
      method: 'POST',
      body: { seq: Number(seq), status, note: note.join(' ') || undefined },
    })
    console.log(`已把 #${out.message.seq} 标记为 ${out.message.verification.status}`)
    process.exit(0)
  }

  if (command === 'join') {
    const code = args[0]
    if (!code) throw new Error('要给授权码')
    const { group } = await call('/api/groups/join', { method: 'POST', body: { code: String(code).trim() } })
    console.log(`已加入「${group.name}」，成员：${group.members.map((m) => m.name).join('、')}`)
    process.exit(0)
  }

  throw new Error(`不认识这个命令：${command}（跑 node agent-cli.js help 看用法）`)
} catch (error) {
  console.error(String(error?.message || error))
  process.exit(1)
}

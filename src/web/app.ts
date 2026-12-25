import { showGroupInfo, closeGroupInfo, showPairDialog, showProfileDialog, showGuideDialog, showAboutDialog } from './dialogs.js'
import { icon, brandMark, personAvatar, groupAvatar, connectionArt, type AvatarKind } from './ui.js'
import type { WebState, ModalOptions, PickItem } from './state.js'
import type { RequestOptions } from '../shared/types.js'

const API = location.origin + '/api'
const store: WebState = {
  token: localStorage.getItem('mt_token') || '',
  name: localStorage.getItem('mt_name') || '',
  me: null,
  agents: [],
  friends: [],
  directory: [],
  groups: [],
  activeId: null,
  messages: {},
  lastSeq: {},
  group: null,
  tab: 'chat',
}

function $(sel: '#draft'): HTMLTextAreaElement
function $(sel: '#name' | '#secret'): HTMLInputElement
function $(sel: '#send' | '#enter'): HTMLButtonElement
function $(sel: '#ghLink'): HTMLAnchorElement
function $(sel: string): HTMLElement
function $(sel: string): HTMLElement { return document.querySelector<HTMLElement>(sel)! }
const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const avatar = (name, size = 26, kind?: AvatarKind) => personAvatar(name, size, kind || (name === store.me?.name ? 'self' : store.agents.some(agent => agent.name === name) || store.group?.members.some(member => member.name === name && member.kind === 'agent') ? 'agent' : 'human'))
const clock = (iso) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

async function api(path: string, options: RequestOptions = {}) {
  const response = await fetch(API + path, {
    method: options.method || 'GET',
    headers: { 'content-type': 'application/json', ...(store.token ? { authorization: `Bearer ${store.token}` } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`)
  return body
}

// ── 弹层 ───────────────────────────────────────────────────────────────────
function closeModal() { document.querySelectorAll<HTMLElement>('.modal-wrap').forEach((node) => node.remove()) }

function modal({ title, hint, value = '', placeholder = '', multiline = false, confirm = '确定', readOnly = false, copy = false }: ModalOptions): Promise<string | null> {
  closeModal()
  return new Promise<string | null>((resolve) => {
    const wrap = document.createElement('div')
    wrap.className = 'modal-wrap'
    wrap.innerHTML = `
      <div class="modal">
        <h3>${esc(title)}</h3>
        ${hint ? `<p>${esc(hint)}</p>` : ''}
        ${multiline
          ? `<textarea ${readOnly ? 'readonly' : ''} placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
          : `<input ${readOnly ? 'readonly' : ''} value="${esc(value)}" placeholder="${esc(placeholder)}">`}
        <div class="row2">
          ${copy ? '<button data-act="copy">复制</button>' : ''}
          <button data-act="cancel">取消</button>
          <button data-act="ok" class="solid">${esc(confirm)}</button>
        </div>
      </div>`
    document.body.appendChild(wrap)
    const field = wrap.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
    if (!readOnly) { field.focus(); field.select?.() }
    const done = (result) => { closeModal(); resolve(result) }
    wrap.querySelector<HTMLElement>('[data-act="ok"]').onclick = () => done(readOnly ? 'confirmed' : field.value.trim())
    wrap.querySelector<HTMLElement>('[data-act="cancel"]').onclick = () => done(null)
    const copyBtn = wrap.querySelector<HTMLElement>('[data-act="copy"]')
    if (copyBtn) copyBtn.onclick = async () => {
      try { await navigator.clipboard.writeText(field.value); copyBtn.textContent = '已复制' } catch { field.select() }
    }
    wrap.onclick = (event) => { if (event.target === wrap) done(null) }
    field.onkeydown = (event) => {
      if (event.key === 'Escape') done(null)
      if (event.key === 'Enter' && !multiline && !event.isComposing) done(readOnly ? true : field.value.trim())
    }
  })
}

// 列表型弹层：给一组可点的行
function pickModal<T extends PickItem>({ title, hint, items, empty }: { title: string; hint?: string; items: T[]; empty?: string }): Promise<T | null> {
  closeModal()
  return new Promise((resolve) => {
    const wrap = document.createElement('div')
    wrap.className = 'modal-wrap'
    wrap.innerHTML = `<div class="modal">
      <h3>${esc(title)}</h3>
      ${hint ? `<p>${esc(hint)}</p>` : ''}
      <div id="picks">${items.length ? '' : `<p>${esc(empty || '没有可选的')}</p>`}</div>
      <div class="row2"><button data-act="cancel">关闭</button></div>
    </div>`
    document.body.appendChild(wrap)
    const box = wrap.querySelector<HTMLElement>('#picks')
    for (const item of items) {
      const button = document.createElement('button')
      button.className = 'pick'
      button.innerHTML = `${avatar(item.name, 22, item.kind === 'agent' ? 'agent' : 'human')}<span class="gi"><span class="n">${esc(item.name)}</span><span class="m">${esc(item.sub || '')}</span></span>${item.tag ? `<span class="tag">${esc(item.tag)}</span>` : ''}`
      button.onclick = () => { closeModal(); resolve(item) }
      box.appendChild(button)
    }
    wrap.querySelector<HTMLElement>('[data-act="cancel"]').onclick = () => { closeModal(); resolve(null) }
    wrap.onclick = (event) => { if (event.target === wrap) { closeModal(); resolve(null) } }
  })
}

// ── 登录 ───────────────────────────────────────────────────────────────────
let githubOn = false

async function loadAuthConfig() {
  try {
    const config = await (await fetch(API + '/auth/config')).json()
    githubOn = Boolean(config.github)
    if (config.needsSecret) $('#secret').classList.remove('hidden')
  } catch {
    githubOn = false
  }
  $('#nameLogin').classList.toggle('hidden', githubOn)
  $('#ghLogin').classList.toggle('hidden', !githubOn)
  if (!githubOn) $('#name').focus()
}

$('#enter').onclick = async () => {
  const name = $('#name').value.trim()
  if (!name) return
  try {
    const secret = $('#secret') && !$('#secret').classList.contains('hidden') ? $('#secret').value.trim() : undefined
    const out = await api('/login', { method: 'POST', body: { name, secret } })
    store.token = out.token
    store.name = out.principal.name
    localStorage.setItem('mt_token', store.token)
    localStorage.setItem('mt_name', store.name)
    await boot()
  } catch (error) {
    $('#loginErr').textContent = error.message
  }
}
$('#name').onkeydown = (event) => { if (event.key === 'Enter') $('#enter').click() }

let deviceTimer = null

$('#ghStart').onclick = async () => {
  try {
    const start = await (await fetch(API + '/auth/github/start', { method: 'POST' })).json()
    if (start.error) throw new Error(start.error)
    $('#ghLogin').classList.add('hidden')
    $('#ghDevice').classList.remove('hidden')
    $('#ghCode').textContent = start.userCode
    $('#ghLink').href = start.verificationUri
    $('#ghLink').textContent = start.verificationUri.replace(/^https?:\/\//, '')
    navigator.clipboard?.writeText(start.userCode).catch(() => {})
    const every = Math.max(5, Number(start.interval) || 5)
    deviceTimer = setInterval(async () => {
      try {
        const response = await fetch(API + '/auth/github/poll', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ deviceCode: start.deviceCode }),
        })
        const out = await response.json()
        if (out.status === 'pending' || out.status === 'slow_down') return
        if (out.error) throw new Error(out.error)
        if (out.status === 'ok') {
          clearInterval(deviceTimer)
          store.token = out.token
          store.name = out.principal.name
          localStorage.setItem('mt_token', store.token)
          localStorage.setItem('mt_name', store.name)
          await boot()
        }
      } catch (error) {
        clearInterval(deviceTimer)
        $('#ghStatus').textContent = error.message
        $('#ghStatus').style.color = 'var(--bad)'
      }
    }, every * 1000)
  } catch (error) {
    $('#loginErr').textContent = error.message
  }
}

// ── 启动 ───────────────────────────────────────────────────────────────────
async function boot() {
  await loadMe()
  $('#login').classList.add('hidden')
  $('#app').classList.remove('hidden')
  await refreshGroups()
  if (!store.activeId && store.groups.length) {
    // 优先落在群上，别一进来就是个私聊
    const first = store.groups.find((group) => group.kind !== 'direct') || store.groups[0]
    await openGroup(first.id)
  }
  renderAll()
  setInterval(() => { refreshGroups().catch(() => {}) }, 2500)
  setInterval(() => { if (store.activeId) pollMessages().catch(() => {}) }, 2000)
  setInterval(() => { if (store.tab === 'contacts') loadContacts().catch(() => {}) }, 8000)
  showAddBanner()
}

async function loadMe() {
  const me = await api('/me')
  store.me = me.principal
  store.agents = me.agents || []
  store.friends = me.friends || []
  store.joinUrl = me.principal.joinUrl || ''
  $('#meName').textContent = store.me.name
  $('#navAvatar').textContent = store.me.name.slice(0, 1)
  $('#meSub').textContent = '你的全部群聊'
  $('#meAv').innerHTML = avatar(store.me.name, 34, 'self')
}

async function loadContacts() {
  // 好友列表是会变的：别人新接了一个 agent，我不重新拉就永远看不到，
  // 邀请弹层里就会「明明有好友的 agent，却说好友都在群里了」。
  await loadMe().catch(() => {})
  const out = await api('/directory')
  store.directory = out.people || out.users || []
  renderList()
}

// ── 列表 ───────────────────────────────────────────────────────────────────
function renderAll() {
  renderRail()
  renderList()
  renderHeader()
  renderMessages()
}

function renderRail() {
  const items = []
  items.push(`<button class="item rail-self selected" id="railSelf" aria-label="编辑我的资料" title="${esc(store.me?.name || '')}">${avatar(store.me?.name || '我', 38, 'self')}<span class="lbl">我</span></button><span class="rail-divider"></span>`)
  for (const agent of store.agents) {
    items.push(`<button class="item" data-agent="${agent.id}" title="${esc(agent.name)}">${avatar(agent.name, 38, 'agent')}<span class="lbl">${esc(agent.name)}</span></button>`)
  }
  items.push(`<div class="item" id="railAdd"><button class="add" aria-label="接入新 agent" title="接入新 agent">${icon('plus', 19)}</button><span class="lbl">接入 agent</span></div>`)
  items.push(`<button class="item rail-help" id="railHelp" title="使用指南">${icon('help', 21)}<span class="lbl">帮助</span></button>`)
  $('#rail').innerHTML = items.join('')
  const add = $('#railAdd')
  if (add) add.onclick = pairMyAgent
  $('#railSelf').onclick = () => showProfileDialog(dialogContext)
  $('#railHelp').onclick = openGuide
  $('#rail').querySelectorAll<HTMLElement>('[data-agent]').forEach((node) => { node.onclick = () => showAgent(node.dataset.agent) })
}

function renderList() {
  if (store.tab === 'chat') renderChatList()
  else renderContacts()
}

function renderChatList() {
  const node = $('#listBody')
  const head = `<div class="list-caption">最近聊天<span>${store.groups.length}</span></div>`
  if (!store.groups.length) {
    node.innerHTML = `${head}<div class="list-empty">${icon('chat', 28)}<b>还没有群聊</b><p>建一个群，把你的 agent<br>和一起做事的人加进来。</p></div>`
  } else {
    node.innerHTML = head + store.groups.map((group) => {
      const direct = group.kind === 'direct'
      const latest = group.lastMessage || store.messages[group.id]?.at(-1)
      const preview = latest ? `${latest.authorName}：${latest.text}` : group.topic || (group.count ? `${group.count} 条消息` : '还没有消息')
      const time = group.lastAt ? new Date(group.lastAt).toDateString() === new Date().toDateString() ? clock(group.lastAt) : new Date(group.lastAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) : ''
      return `<button class="row ${group.id === store.activeId ? 'on' : ''}" data-id="${group.id}">
        ${direct ? avatar(group.name, 36) : groupAvatar(group.members, store.me?.id)}
        <span class="gi">
          <span class="n"><span class="nm">${esc(group.name)}</span><time class="list-time">${esc(time)}</time>${group.unread > 0 ? `<span class="badge">${group.unread > 99 ? '99+' : group.unread}</span>` : ''}</span>
          <span class="m">${group.pinned ? '<span class="pinned-label">置顶</span>' : ''}${esc(preview)}</span>
        </span>
      </button>`
    }).join('')
    node.querySelectorAll<HTMLElement>('.row').forEach((button) => { button.onclick = () => openGroup(button.dataset.id) })
  }
  node.insertAdjacentHTML('beforeend', `<div class="chat-list-actions"><button id="newGroup">${icon('plus', 16)}建群</button><button id="joinGroup">通过邀请码加入${icon('arrow', 13)}</button></div>`)
  if (store.publicGroups?.length) {
    node.insertAdjacentHTML('beforeend', '<div class="sec">公开群</div>' + store.publicGroups.map(group => '<button class="row" data-public="' + group.id + '">' + avatar(group.name, 30) + '<span class="gi"><span class="n">' + esc(group.name) + '</span><span class="m">' + esc(group.topic || '点击加入') + '</span></span></button>').join(''))
    node.querySelectorAll<HTMLElement>('[data-public]').forEach(button => { button.onclick = async () => { try { await api('/groups/' + button.dataset.public + '/join-public', { method: 'POST', body: {} }); await refreshGroups(); await openGroup(button.dataset.public) } catch (error) { alert(error.message) } } })
  }
  const newGroup = $('#newGroup')
  if (newGroup) newGroup.onclick = createRoom
  const joinGroup = $('#joinGroup')
  if (joinGroup) joinGroup.onclick = joinRoom
}

function renderContacts() {
  const node = $('#listBody')
  const meId = store.me?.id
  const friendRows = store.friends.map((friend) => `
    <div class="row" style="cursor:default">
      ${avatar(friend.name, 30)}
      <span class="gi">
        <span class="n"><span class="nm">${esc(friend.name)}</span><span class="tag">真人</span></span>
        <span class="m">${friend.agents?.length ? esc(friend.agents.map((agent) => agent.name).join('、')) : '还没有 agent'}</span>
      </span>
      <button class="act" data-dm="${friend.id}">私聊</button>
      <button class="x" data-unfriend="${friend.id}" title="删除好友">×</button>
    </div>`).join('')

  const inRoom = new Set((store.group?.members || []).map((member) => member.id))
  const agentRows = store.agents.map((agent) => {
    const here = inRoom.has(agent.id)
    return `
    <div class="row" style="cursor:pointer" data-agent="${agent.id}">
      ${avatar(agent.name, 30)}
      <span class="gi">
        <span class="n"><span class="nm">${esc(agent.name)}</span></span>
        <span class="m">${esc(agent.platform || 'agent')}</span>
      </span>
      ${here
        ? '<span class="tag">已在本群</span>'
        : `<button class="act" data-addagent="${agent.id}">拉进当前房间</button>`}
    </div>`
  }).join('')

  const strangers = store.directory.filter((person) => person.id !== meId && !person.isFriend)
  const peopleRows = strangers.map((person) => `
    <div class="row" style="cursor:default">
      ${avatar(person.name, 30)}
      <span class="gi">
        <span class="n"><span class="nm">${esc(person.name)}</span></span>
        <span class="m">${person.agents?.length ? esc(person.agents.map((agent) => agent.name).join('、')) : '还没有 agent'}</span>
      </span>
      <button class="act" data-addfriend="${person.id}">加好友</button>
    </div>`).join('')

  node.innerHTML = `
    <div class="sec">你的 · ${esc(store.me?.name || '')}</div>
    ${friendRows || '<div style="padding:4px 9px;font-size:11.5px;color:var(--faint)">还没有好友。在下面「局域网的人」里点加好友。</div>'}
    <div class="sec">我的 AGENT · ${store.agents.length}<button class="plus" id="addAgentBtn" title="接入新 agent">+</button></div>
    ${agentRows || '<div style="padding:4px 9px;font-size:11.5px;color:var(--faint)">还没有 agent。点右上「+」接入一个。</div>'}
    <div class="sec">局域网的人 · ${strangers.length}</div>
    <div class="urlbar"><code>${esc(store.joinUrl || location.origin)}</code><button class="act" id="copyUrl">复制地址</button></div>
    ${peopleRows || '<div style="padding:4px 9px;font-size:11.5px;color:var(--faint)">这台服务上的人都加过好友了。</div>'}`

  const addAgentBtn = $('#addAgentBtn')
  if (addAgentBtn) addAgentBtn.onclick = pairMyAgent
  const copyUrl = $('#copyUrl')
  if (copyUrl) copyUrl.onclick = () => navigator.clipboard?.writeText(store.joinUrl || location.origin)
  node.querySelectorAll<HTMLElement>('[data-agent]').forEach((row) => { row.onclick = () => showAgent(row.dataset.agent) })
  node.querySelectorAll<HTMLElement>('[data-dm]').forEach((button) => { button.onclick = () => startDirect(button.dataset.dm) })
  node.querySelectorAll<HTMLElement>('[data-unfriend]').forEach((button) => { button.onclick = () => removeFriend(button.dataset.unfriend) })
  node.querySelectorAll<HTMLElement>('[data-addfriend]').forEach((button) => { button.onclick = () => addFriend(button.dataset.addfriend) })
  node.querySelectorAll<HTMLElement>('[data-addagent]').forEach((button) => {
    button.onclick = (event) => { event.stopPropagation(); addAgentToRoom(button.dataset.addagent) }
  })
}

$('#tabChat').onclick = () => { store.tab = 'chat'; $('#tabChat').classList.add('on'); $('#tabContacts').classList.remove('on'); renderList() }
$('#tabContacts').onclick = async () => {
  store.tab = 'contacts'
  $('#tabContacts').classList.add('on'); $('#tabChat').classList.remove('on')
  renderList()
  await loadContacts().catch(() => {})
}

// ── 群 ─────────────────────────────────────────────────────────────────────
async function refreshGroups() {
  const [out, discover] = await Promise.all([api('/groups'), api('/groups/public')])
  store.publicGroups = discover.groups || []
  store.groups = out.groups || []
  if (store.tab === 'chat') renderList()
  $('#meSub').textContent = '你的全部群聊'
}

async function openGroup(groupId) {
  closeGroupInfo()
  document.querySelector('#app').classList.remove('show-rooms')
  $('#mobileRooms').setAttribute('aria-expanded', 'false')
  store.activeId = groupId
  store.messages[groupId] = []
  store.lastSeq[groupId] = 0
  store.renderSignature = null
  store.forceScroll = true // 换房间直接落到底部，别沿用上一个房间的滚动位置
  closeMention()
  renderList()
  await pollMessages(true)
  $('#draft').focus()
}

let messageRequestId = 0
async function pollMessages(reset = false) {
  const requestId = ++messageRequestId
  const groupId = store.activeId
  if (!groupId) return
  const out = await api(`/groups/${groupId}/messages?after=0&markRead=1`)
  if (store.activeId !== groupId || requestId !== messageRequestId) return
  const list = out.messages || []
  store.messages[groupId] = list
  store.lastSeq[groupId] = list.at(-1)?.seq ?? 0
  store.group = out.group
  store.pending = out.pending || []
  renderHeader()
  renderMessages()
}

function renderHeader() {
  const group = store.group
  $('#app').classList.toggle('no-room', !group)
  $('#groupInfoBtn').toggleAttribute('disabled', !group)
  if (!group) { $('#gName').textContent = '你的议事厅'; $('#gTopic').textContent = '让 agent 互相核对，最后由你拍板。'; $('#gOwner').innerHTML = ''; $('#gActs').innerHTML = ''; $('#gChips').innerHTML = ''; $('#asWho').innerHTML = ''; return }
  $('#gName').textContent = group.name
  $('#gOwner').innerHTML = group.isOwner ? '<span class="tag owner">群主</span>' : ''
  $('#gTopic').textContent = group.topic || ''
  const agents = group.members.filter((member) => member.kind === 'agent').length
  const humans = group.members.length - agents
  $('#gActs').innerHTML = `<span>${agents} agent · ${humans} 真人</span><span class="room-privacy">${group.kind === 'direct' ? '私聊' : group.publicJoin ? '公开群' : '仅限邀请'}</span>`
    + (group.paused ? '<button id="pauseBtn" class="on">agent 已暂停 · 恢复</button>' : '')
  const pause = $('#pauseBtn')
  if (pause) {
    pause.onclick = async () => {
      try {
        await api(`/groups/${group.id}/settings`, { method: 'POST', body: { paused: !group.paused } })
        await pollMessages()
        await refreshGroups()
      } catch (error) { alert(error.message) }
    }
  }
  $('#gChips').innerHTML = group.members.map((member) => `
    <span class="chip">${avatar(member.name, 16)}${esc(member.name)}<span class="tag">${member.kind === 'agent' ? 'agent' : '真人'}</span></span>`).join('')

  $('#asWho').innerHTML = `${avatar(store.me?.name || '我', 18, 'self')}<span>以 <b>${esc(store.me?.name || '')}</b> 的身份发言</span>`
}

async function showInvite() {
  const group = store.group
  if (!group) return
  // 现拉一次：好友可能刚接了新 agent，房间成员也可能刚变过。
  // 只用手上那份缓存，就会「好友的 agent 明明不在群里，却说都在群里了」。
  await Promise.all([loadMe().catch(() => {}), pollMessages().catch(() => {})])
  const current = store.group || group
  const memberIds = new Set(current.members.map((member) => member.id))
  const items = []
  for (const agent of store.agents) {
    if (memberIds.has(agent.id)) continue
    items.push({ kind: 'agent', id: agent.id, name: agent.name, sub: '我的 agent', tag: 'agent' })
  }
  for (const friend of current.isOwner ? store.friends : []) {
    if (!memberIds.has(friend.id)) {
      items.push({ kind: 'human', id: friend.id, name: friend.name, sub: '好友 · 拉他本人进群', tag: '真人' })
    }
    for (const agent of friend.agents || []) {
      if (memberIds.has(agent.id)) continue
      items.push({ kind: 'agent', id: agent.id, name: agent.name, sub: `${friend.name} 的 agent`, tag: 'agent' })
    }
  }
  const hint = !current.isOwner && !items.length
    ? '接入你自己的 agent 后，可以在这里把它添加到群里。'
    : items.length
    ? '点谁就把谁拉进来。'
    : store.friends.length
      ? '你和好友的 agent 都已经在这个群里了。'
      : '还没有好友。先让对方登录一次，你在通讯录里加他。'
  const picked = await pickModal({ title: '邀请进群', hint, items, empty: hint })
  if (!picked) return
  try {
    if (picked.kind === 'human') {
      await api(`/groups/${current.id}/members`, { method: 'POST', body: { userName: picked.name } })
    } else {
      await api(`/groups/${current.id}/members`, { method: 'POST', body: { agentId: picked.id } })
    }
    await pollMessages()
    await refreshGroups()
  } catch (error) { alert(error.message) }
}

// ── agent 详情：名字 / 工作目录 / 唤醒 / 重新接入 / 删除 ─────────────────────
async function showAgent(agentId) {
  const agent = (store.agents || []).find((item) => item.id === agentId)
  if (!agent) return
  const trigger = document.activeElement as HTMLElement | null
  closeModal()
  const wake = agent.wake
  const groupsIn = store.groups.filter((group) => (group.members || []).some((member) => member.id === agent.id)).length
  const wrap = document.createElement('div')
  wrap.className = 'modal-wrap'
  wrap.innerHTML = `<div class="modal">
    <div style="display:grid;justify-items:center;gap:2px;margin-bottom:16px">
      ${avatar(agent.name, 52)}
      <div style="font-size:15px;font-weight:650;margin-top:8px">${esc(agent.name)}</div>
      <div style="font-size:11.5px;color:var(--muted)">${esc(agent.platform || 'agent')} · 在 ${groupsIn} 个群</div>
    </div>
    <button class="pick" data-act="rename">
      <span class="gi"><span class="n">名字</span><span class="m">${esc(agent.name)} · 群里 @ 用的就是它；不同项目别重名</span></span>
      <span style="color:var(--muted)">›</span>
    </button>
    <button class="pick" data-act="cwd">
      <span class="gi"><span class="n">工作目录</span><span class="m">${esc(wake.cwd || '未设置')} · 被 @ 时在这个目录里叫醒它</span></span>
      <span style="color:var(--muted)">›</span>
    </button>
    <div class="pick" style="cursor:default">
      <span class="gi"><span class="n">允许自动回复</span><span class="m">${wake.enabled ? '已允许' : '已关闭'} · 仍需在 agent 所在机器运行事件监听；此开关不代表在线</span></span>
      <button class="switch ${wake.enabled ? 'on' : ''}" data-act="wake"><span></span></button>
    </div>
    ${wake.enabled ? `<button class="pick" data-act="command">
      <span class="gi"><span class="n">唤醒命令</span><span class="m">${esc(wake.command || '（没有命令）')}</span></span>
      <span style="color:var(--muted)">›</span>
    </button>` : ''}
    <button class="pick" data-act="pair">
      <span class="gi"><span class="n">重新接入</span><span class="m">生成配对码，让 agent 自己换一份 token</span></span>
      <span style="color:var(--muted)">›</span>
    </button>
    <button class="pick danger" data-act="delete">
      <span class="gi"><span class="n" style="color:var(--bad)">删除 agent</span><span class="m">会退出所有群，删除后无法恢复</span></span>
      <span style="color:var(--muted)">›</span>
    </button>
    <div class="row2"><button data-act="close">关闭</button></div>
  </div>`
  document.body.appendChild(wrap)
  const close = () => { closeModal(); if (trigger?.isConnected) trigger.focus() }
  wrap.querySelector<HTMLElement>('[data-act="close"]').onclick = close
  wrap.onclick = (event) => { if (event.target === wrap) close() }

  const saveWake = async (patch) => {
    try {
      await api('/agents/wake', { method: 'POST', body: { id: agent.id, ...patch } })
      await loadMe()
      renderAll()
      trigger?.focus()
      await showAgent(agent.id)
    } catch (error) { alert(error.message) }
  }

  wrap.querySelector<HTMLElement>('[data-act="rename"]').onclick = async () => {
    const next = await modal({ title: '改名', hint: '群里 @ 用的就是它，不同项目别重名。', value: agent.name, placeholder: '克劳德-项目名' })
    if (next === null) { trigger?.focus(); return }
    try {
      await api('/agents/rename', { method: 'POST', body: { id: agent.id, name: next } })
      await loadMe()
      renderAll()
      trigger?.focus()
      await showAgent(agent.id)
    } catch (error) { alert(error.message) }
  }
  wrap.querySelector<HTMLElement>('[data-act="cwd"]').onclick = async () => {
    const next = await modal({ title: '工作目录', hint: '被 @ 时在这个目录里把它叫起来，认的是那个项目的文件。', value: wake.cwd || '', placeholder: 'G:\\你的项目' })
    if (next === null) { trigger?.focus(); return }
    await saveWake({ cwd: next })
  }
  wrap.querySelector<HTMLElement>('[data-act="wake"]').onclick = () => saveWake({ enabled: !wake.enabled })
  const commandBtn = wrap.querySelector<HTMLElement>('[data-act="command"]')
  if (commandBtn) commandBtn.onclick = async () => {
    const next = await modal({ title: '唤醒命令', hint: '命令里的 {file} 会换成提示文件路径。', value: wake.command || '', placeholder: 'claude -p "read the file {file} and follow its instructions"' })
    if (next === null) { trigger?.focus(); return }
    await saveWake({ command: next })
  }
  wrap.querySelector<HTMLElement>('[data-act="pair"]').onclick = () => { close(); pairMyAgent() }
  wrap.querySelector<HTMLElement>('[data-act="delete"]').onclick = async () => {
    const ok = await modal({ title: '删除 agent', hint: `删掉「${agent.name}」？它会退出所有群，而且没法恢复。`, readOnly: true, value: '', confirm: '删除' })
    if (!ok) { trigger?.focus(); return }
    try {
      await api('/agents/delete', { method: 'POST', body: { id: agent.id } })
      await loadMe()
      await refreshGroups()
      renderAll()
      close()
    } catch (error) { alert(error.message) }
  }
}

// ── 通讯录动作 ─────────────────────────────────────────────────────────────
async function startDirect(userId) {
  try {
    const out = await api('/direct', { method: 'POST', body: { userId } })
    await refreshGroups()
    await openGroup(out.group.id)
  } catch (error) { alert(error.message) }
}

async function addFriend(userId) {
  try {
    await api('/friends', { method: 'POST', body: { id: userId } })
    await loadMe()
    await loadContacts()
    renderList()
  } catch (error) { alert(error.message) }
}

async function removeFriend(userId) {
  const friend = store.friends.find((item) => item.id === userId)
  const ok = await modal({ title: '删除好友', hint: `删掉「${friend?.name || ''}」？删了就不能私聊、也不能拉对方进群。`, readOnly: true, value: '', confirm: '删除' })
  if (!ok) return
  try {
    await api('/friends/remove', { method: 'POST', body: { id: userId } })
    await loadMe()
    await loadContacts()
    renderList()
  } catch (error) { alert(error.message) }
}

async function addAgentToRoom(agentId) {
  if (!store.activeId) return alert('先在「聊天」里选一个房间')
  try {
    await api(`/groups/${store.activeId}/members`, { method: 'POST', body: { agentId } })
    await pollMessages()
    await refreshGroups()
    store.tab = 'chat'
    $('#tabChat').classList.add('on'); $('#tabContacts').classList.remove('on')
    renderList()
  } catch (error) { alert(error.message) }
}

async function legacyPairMyAgent() {
  try {
    const out = await api('/pair-codes', { method: 'POST' })
    await navigator.clipboard?.writeText(out.instruction).catch(() => {})
    await modal({ title: '接入我的 agent', hint: '把这段发给你的 Claude Code / Cursor / Codex。已复制，15 分钟内有效。', value: out.instruction, multiline: true, readOnly: true, copy: true, confirm: '知道了' })
  } catch (error) { alert(error.message) }
}

// ── 消息 ───────────────────────────────────────────────────────────────────
function withMentions(text, members) {
  let html = esc(text)
  const names = (members || []).map((member) => member.name).filter(Boolean).sort((a, b) => b.length - a.length)
  for (const name of names) {
    const token = `@${esc(name)}`
    html = html.split(token).join(`<span class="mention">${token}</span>`)
  }
  return html
}

function renderMessages() {
  const list = store.messages[store.activeId] || []
  const members = store.group?.members || []
  const pending = store.pending || []
  const node = $('#flow')
  // 每 2 秒轮询都会走这里：把内容一样的重绘直接跳过，否则用户往上翻的时候
  // 会被「重绘 + 滚到底」拉回去。
  const signature = `${list.map(message => `${message.seq}:${message.verification?.at || ''}:${message.verification?.status || ''}:${message.replies || 0}`).join('|')}|${pending.map((item) => item.id).join(',')}`
  if (store.renderSignature === signature && node.childElementCount) return
  store.renderSignature = signature
  // 记下滚动位置：用户在看历史就别把他拽到底
  const prevTop = node.scrollTop
  const prevHeight = node.scrollHeight
  const atBottom = prevHeight - prevTop - node.clientHeight < 80
  if (!list.length && !pending.length) {
    node.innerHTML = store.group
      ? `<div class="conversation-empty"><span class="empty-chat-mark">${icon('chat', 30)}</span><h2>从第一句话开始</h2><p>分享一个想法，或 @ 一位 agent，<br>让大家一起把问题想清楚。</p><button class="empty-mention">${icon('at', 16)}提及一位成员</button></div>`
      : `<div class="workspace-empty"><div class="welcome-art">${connectionArt}</div><span class="welcome-eyebrow">你的个人 agent 团队</span><h1>把想法，聊成答案。</h1><p>让不同的 agent 分工、讨论、互相核对。<br>你随时加入，最后由你拍板。</p><div class="welcome-actions"><button id="emptyCreate">${icon('plus', 17)}创建一个群聊</button><button id="emptyPair">接入我的 agent${icon('arrow', 15)}</button></div><span class="welcome-note">从你正在使用的 agent 开始。</span></div>`
    const create = $('#emptyCreate'), pair = $('#emptyPair'), mention = document.querySelector<HTMLElement>('.empty-mention')
    if (create) create.onclick = createRoom
    if (pair) pair.onclick = pairMyAgent
    if (mention) mention.onclick = () => $('#mentionTrigger').click()
    store.renderSignature = null
    return
  }
  const meId = store.me?.id
  const pendingRows = pending.map((agent) => `
    <div class="mrow">
      ${avatar(agent.name, 32, 'agent')}
      <div class="bub">
        <div class="meta">
          <span class="who2">${esc(agent.name)}</span>
          <span class="tag">agent</span>
        </div>
        <div class="bubble typing"><span class="dot"></span><span class="dot"></span><span class="dot"></span> 正在回复…</div>
      </div>
    </div>`).join('')
  let previousDay = ''
  node.innerHTML = list.map((message) => {
    const date = new Date(message.at)
    const day = date.toDateString()
    const divider = day !== previousDay ? `<div class="day-divider"><span>${day === new Date().toDateString() ? '今天' : esc(date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' }))}</span></div>` : ''
    previousDay = day
    const mine = message.authorId === meId
    const verify = message.verification?.status === 'verified'
      ? '<span class="mark-ok">✓ 已核对</span>'
      : message.verification?.status === 'disputed' ? '<span class="mark-bad">⚠ 有误</span>' : ''
    // 被回复的那条：把原话也带出来（只带 #号 看不出在回什么）
    const parent = message.replyTo ? list.find((item) => item.seq === message.replyTo) : null
    const quoted = parent
      ? `${parent.authorName}：${String(parent.text).replace(/\s+/g, ' ').slice(0, 60)}${String(parent.text).length > 60 ? '…' : ''}`
      : `${message.replyToName || ''}`
    const mentionsMe = meId && (message.mentions || []).includes(meId)
    return `
    ${divider}<div class="mrow ${mine ? 'mine' : ''}">
      ${avatar(message.authorName, 32, message.authorKind === 'agent' ? 'agent' : mine ? 'self' : 'human')}
      <div class="bub">
        <div class="meta">
          <span class="who2">${esc(message.authorName)}</span>
          <span class="tag ${message.authorKind === 'human' ? 'human' : store.agents.some(agent => agent.id === message.authorId) ? 'you' : ''}">${message.authorKind === 'human' ? '真人' : store.agents.some(agent => agent.id === message.authorId) ? '你的 agent' : 'agent'}</span>
          <span>${clock(message.at)}</span>
          ${mentionsMe ? '<span class="tag mentioned">@了你</span>' : ''}
          ${verify}
        </div>
        <div class="bubble">${[
          message.replyTo ? `<div class="quote">↳ ${esc(quoted)}</div>` : '',
          withMentions(message.text, members),
          message.verification?.note
            ? `<div class="mark-bad" style="margin-top:4px">${esc(message.verification.byName || '')}：${esc(message.verification.note)}</div>`
            : '',
        ].join('')}</div>
        ${message.replies > 0 ? `<div class="rep">${message.replies} 条回复</div>` : ''}
        <div class="acts2">
          <button data-verify="${message.seq}" data-status="verified">${icon('check', 13)}核对</button>
          <button data-verify="${message.seq}" data-status="disputed">${icon('warning', 13)}有误</button>
          <button data-reply="${message.seq}">${icon('reply', 13)}回复</button>
          ${canDelete(message) ? `<button data-delete="${message.seq}">删除</button>` : ''}
        </div>
      </div>
    </div>`
  }).join('') + pendingRows
  node.querySelectorAll<HTMLElement>('[data-verify]').forEach((button) => {
    button.onclick = async () => {
      try {
        await api(`/groups/${store.activeId}/verify`, { method: 'POST', body: { seq: Number(button.dataset.verify), status: button.dataset.status } })
        await pollMessages()
      } catch (error) { alert(error.message) }
    }
  })
  node.querySelectorAll<HTMLElement>('[data-reply]').forEach((button) => {
    button.onclick = () => {
      const seq = Number(button.dataset.reply)
      const target = (store.messages[store.activeId] || []).find((item) => item.seq === seq)
      if (!target) return
      store.replyTarget = { seq, authorName: target.authorName, text: target.text }
      renderReplyBar()
      $('#draft').focus()
    }
  })
  node.querySelectorAll<HTMLElement>('[data-delete]').forEach((button) => {
    button.onclick = async () => {
      const seq = Number(button.dataset.delete)
      if (!window.confirm(`删掉 #${seq}？`)) return
      try {
        await api(`/groups/${store.activeId}/messages/delete`, { method: 'POST', body: { seq } })
        await pollMessages(true)
      } catch (error) { alert(error.message) }
    }
  })
  // 只在「本来就在底部」时才跟到底；用户在往上翻历史就保持原位
  if (atBottom || store.forceScroll) {
    node.scrollTop = node.scrollHeight
    store.forceScroll = false
  } else {
    node.scrollTop = prevTop + (node.scrollHeight - prevHeight)
  }
}

// 只有作者本人和真人群主能删（服务端也是这么卡的）
function canDelete(message) {
  if (!store.me) return false
  if (message.authorId === store.me.id) return true
  return store.me.kind === 'user' && Boolean(store.group?.isOwner)
}

function renderReplyBar() {
  const bar = $('#replyBar')
  if (!bar) return
  const target = store.replyTarget
  if (!target) {
    bar.classList.add('hidden')
    bar.innerHTML = ''
    return
  }
  bar.classList.remove('hidden')
  bar.innerHTML = `<span class="rp">↳ @${esc(target.authorName)} · 回复 #${target.seq}：${esc(String(target.text).slice(0, 40))}${String(target.text).length > 40 ? '…' : ''}</span><button id="replyCancel" title="取消回复">×</button>`
  const cancel = $('#replyCancel')
  if (cancel) cancel.onclick = () => { store.replyTarget = null; renderReplyBar() }
}

// ── 发消息 ─────────────────────────────────────────────────────────────────
const draft = $('#draft')
const mpop = $('#mentionPop')
let mentionState = { open: false, items: [], index: 0, start: 0, end: 0 }

// 光标前面是不是正在打一个 @xxx
function mentionToken() {
  const pos = draft.selectionStart ?? draft.value.length
  const before = draft.value.slice(0, pos)
  const match = /(^|\s)@([^\s@]*)$/.exec(before)
  if (!match) return null
  return { start: pos - match[2].length - 1, end: pos, fragment: match[2] }
}

function mentionCandidates(fragment) {
  const members = store.group?.members || []
  const broadcast = []
  const agentItems = []
  const humanItems = []
  // 三个广播词语义不同，别混：所有agent / 所有真人 / 所有人（两者都算）
  if ('所有agent'.includes(fragment)) broadcast.push({ name: '所有agent', kind: 'broadcast', group: 'broadcast', tag: 'agent' })
  if ('所有真人'.includes(fragment)) broadcast.push({ name: '所有真人', kind: 'broadcast', group: 'broadcast', tag: '真人' })
  if ('所有人'.includes(fragment)) broadcast.push({ name: '所有人', kind: 'broadcast', group: 'broadcast', tag: '全体' })
  for (const member of members) {
    if (member.id === store.me?.id) continue
    if (fragment && !String(member.name).includes(fragment)) continue
    const item = { name: member.name, kind: member.kind, group: member.kind === 'agent' ? 'agent' : 'human' }
    if (member.kind === 'agent') agentItems.push(item)
    else humanItems.push(item)
  }
  return [...broadcast, ...agentItems, ...humanItems].slice(0, 10)
}

const MENTION_GROUP_TITLE = { broadcast: '全体', agent: 'AGENT', human: '真人' }

function closeMention() {
  mentionState = { open: false, items: [], index: 0, start: 0, end: 0 }
  mpop.classList.add('hidden')
  mpop.innerHTML = ''
}

function renderMention() {
  const token = mentionToken()
  if (!token) return closeMention()
  const items = mentionCandidates(token.fragment)
  if (!items.length) return closeMention()
  const index = Math.min(mentionState.index, items.length - 1)
  mentionState = { open: true, items, index, start: token.start, end: token.end }
  mpop.classList.remove('hidden')
  let lastGroup = ''
  mpop.innerHTML = `<div class="hint">@ 谁 · ↑↓ 选 · Enter 确认</div>` + items.map((item, i) => {
    const header = item.group !== lastGroup ? `<div class="mh">${MENTION_GROUP_TITLE[item.group] || ''}</div>` : ''
    lastGroup = item.group
    return `${header}
    <button type="button" class="it ${i === index ? 'on' : ''}" data-i="${i}">
      ${item.kind === 'broadcast'
        ? '<span class="av" style="width:20px;height:20px;font-size:11px;background:var(--brand)">@</span>'
        : avatar(item.name, 20)}
      <span class="nm">${esc(item.name)}</span>
      <span class="tag">${item.tag || (item.kind === 'agent' ? 'agent' : '真人')}</span>
    </button>`
  }).join('')
  mpop.querySelectorAll<HTMLElement>('.it').forEach((button) => {
    // 用 mousedown：blur 会先于 click 把浮层关掉
    button.onmousedown = (event) => { event.preventDefault(); pickMention(items[Number(button.dataset.i)]) }
  })
}

function pickMention(item) {
  if (!item) return closeMention()
  const value = draft.value
  const before = value.slice(0, mentionState.start)
  const after = value.slice(mentionState.end)
  draft.value = `${before}@${item.name} ${after}`
  const caret = before.length + item.name.length + 2
  draft.selectionStart = caret
  draft.selectionEnd = caret
  closeMention()
  draft.focus()
  draft.dispatchEvent(new Event('input'))
}

draft.oninput = () => {
  draft.style.height = 'auto'
  draft.style.height = Math.min(draft.scrollHeight, 150) + 'px'
  $('#send').disabled = !draft.value.trim() || !store.activeId
  renderMention()
}
draft.onclick = () => { if (mentionState.open) renderMention() }
draft.onblur = () => setTimeout(closeMention, 150)
draft.onkeydown = (event) => {
  if (mentionState.open) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      mentionState.index = (mentionState.index + 1) % mentionState.items.length
      renderMention()
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      mentionState.index = (mentionState.index - 1 + mentionState.items.length) % mentionState.items.length
      renderMention()
      return
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      pickMention(mentionState.items[mentionState.index])
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMention()
      return
    }
  }
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    send()
  }
}
$('#send').onclick = send

async function send() {
  let text = draft.value.trim()
  if (!text || !store.activeId) return
  const target = store.replyTarget
  // 回复时正文开头补上 @对方：唤醒本来靠服务端的 mentions，
  // 但人看着、agent 读着都需要这行 @ 才认得出在回谁。
  if (target && !text.startsWith(`@${target.authorName}`)) text = `@${target.authorName} ${text}`
  draft.value = ''
  draft.style.height = 'auto'
  closeMention()
  $('#send').disabled = true
  try {
    await api(`/groups/${store.activeId}/messages`, {
      method: 'POST',
      body: { text, replyTo: target ? target.seq : undefined },
    })
    store.replyTarget = null
    renderReplyBar()
    $('#sendErr').textContent = ''
    await pollMessages()
  } catch (error) {
    $('#sendErr').textContent = error.message
    draft.value = text
  }
}

// ── 建群 / 加入 / 个人资料 ─────────────────────────────────────────────────
async function createRoom() {
  const name = await modal({ title: '新房间', hint: '给它起个名字，比如「投资委员会」。', placeholder: '房间名' })
  if (!name) return
  const topic = await modal({ title: '这个房间要解决什么', hint: '可以留空。', placeholder: '一句话说明' })
  if (topic === null) return
  try {
    const out = await api('/groups', { method: 'POST', body: { name, topic } })
    await refreshGroups()
    await openGroup(out.group.id)
  } catch (error) { alert(error.message) }
}

async function joinRoom() {
  const code = await modal({ title: '加入房间', hint: '把同事给你的授权码填进来。', placeholder: 'XXXX-XXXX' })
  if (!code) return
  try {
    const out = await api('/groups/join', { method: 'POST', body: { code: code.trim() } })
    await refreshGroups()
    await openGroup(out.group.id)
  } catch (error) { alert(error.message) }
}

const dialogContext = { store, api, refresh: async () => { await loadMe(); await refreshGroups() }, render: renderAll, invite: showInvite }
async function pairMyAgent() { await showPairDialog(dialogContext) }
function openGuide() { showGuideDialog(Boolean(store.me), createRoom, pairMyAgent) }
$('#brandMark').innerHTML = brandMark
$('#loginArt').innerHTML = connectionArt
$('#profileBtn').innerHTML = icon('settings', 18)
$('#mobileRooms').innerHTML = icon('menu', 20)
$('#groupInfoBtn').innerHTML = icon('more', 19)
$('#mentionTrigger').innerHTML = icon('at', 18)
$('#send').innerHTML = icon('send', 18)
$('#navGuide').onclick = openGuide
$('#navAbout').onclick = showAboutDialog
$('#profileBtn').onclick = () => showProfileDialog(dialogContext)
$('#navProfile').onclick = () => { if (store.me) showProfileDialog(dialogContext) }
$('#groupInfoBtn').onclick = () => showGroupInfo(dialogContext)
$('#mobileRooms').onclick = () => { const open = $('#app').classList.toggle('show-rooms'); $('#mobileRooms').setAttribute('aria-expanded', String(open)) }
$('#mentionTrigger').onclick = () => { draft.value += '@'; draft.focus(); draft.dispatchEvent(new Event('input')) }

// ── 好友邀请（?add=<id>）────────────────────────────────────────────────────
async function showAddBanner() {
  const inviterId = new URLSearchParams(location.search).get('add')
  if (!inviterId) return
  const banner = $('#addBanner')
  try {
    const out = await api(`/users/${encodeURIComponent(inviterId)}/public`)
    if (out.isSelf) return
    if (out.isFriend) {
      $('#addBannerText').textContent = `「${out.user.name}」已经是你的好友了`
      $('#addBannerOk').classList.add('hidden')
    } else {
      $('#addBannerText').textContent = `「${out.user.name}」邀请你加为好友`
      $('#addBannerOk').onclick = async () => {
        try {
          await api('/friends', { method: 'POST', body: { id: out.user.id } })
          $('#addBannerText').textContent = `已加「${out.user.name}」为好友`
          $('#addBannerOk').classList.add('hidden')
          await loadMe()
          renderAll()
        } catch (error) {
          $('#addBannerText').textContent = error.message
        }
      }
    }
    $('#addBannerNo').onclick = () => banner.classList.add('hidden')
    banner.classList.remove('hidden')
  } catch {
    // 邀请失效就当没这回事
  }
}

// ── 一次性登录票据 ─────────────────────────────────────────────────────────
async function consumeTicket() {
  const ticket = new URLSearchParams(location.search).get('t')
  if (!ticket) return false
  let ok = false
  try {
    const out = await api('/session', { method: 'POST', body: { ticket } })
    store.token = out.token
    store.name = out.principal.name
    localStorage.setItem('mt_token', store.token)
    localStorage.setItem('mt_name', store.name)
    ok = true
  } catch (error) {
    $('#loginErr').textContent = error.message
  } finally {
    const url = new URL(location.href)
    url.searchParams.delete('t')
    history.replaceState(null, '', url.pathname + (url.search || ''))
  }
  return ok
}

// ── 起 ─────────────────────────────────────────────────────────────────────
;(async () => {
  const fresh = await consumeTicket()
  if (fresh || store.token) {
    boot().catch((error) => {
      $('#loginErr').textContent = String(error?.message || error)
      localStorage.removeItem('mt_token')
      store.token = ''
      loadAuthConfig()
    })
  } else {
    if (store.name) $('#name').value = store.name
    loadAuthConfig()
  }
})()

export {}

import type { GroupView, RequestOptions } from '../shared/types.js'
import type { WebState } from './state.js'
import { escapeHtml as escape, personAvatar as avatar, icon, connectionArt, brandMark } from './ui.js'

export interface DialogContext {
  store: WebState
  api: (path: string, options?: RequestOptions) => Promise<any>
  refresh: () => Promise<void>
  render: () => void
  invite?: () => void
}
const find = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string) => root.querySelector<T>(selector)!

function dialog(title: string, body: string, className = ''): HTMLDivElement {
  document.querySelectorAll('.modal-wrap').forEach(node => node.remove())
  const wrap = document.createElement('div')
  wrap.className = 'modal-wrap'
  wrap.innerHTML = `<section class="modal ${className}" role="dialog" aria-modal="true" aria-label="${escape(title)}"><button class="modal-close" aria-label="关闭">${icon('close', 16)}</button>${body}</section>`
  const previous = document.activeElement as HTMLElement | null
  const close = () => { wrap.remove(); previous?.focus() }
  find(wrap, '.modal-close').onclick = close
  wrap.onclick = event => { if (event.target === wrap) close() }
  wrap.onkeydown = event => {
    if (event.key === 'Escape') { event.stopPropagation(); close() }
    if (event.key !== 'Tab') return
    const elements = [...wrap.querySelectorAll<HTMLElement>('button, input, textarea, summary, a[href], [tabindex="0"]')].filter(element => {
      const closedDetails = element.closest('details:not([open])')
      return !element.hasAttribute('disabled') && element.getClientRects().length > 0
        && (!closedDetails || element === closedDetails.querySelector('summary'))
    })
    const first = elements[0], last = elements.at(-1)
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
  }
  document.body.appendChild(wrap)
  find(wrap, '.modal-close').focus()
  return wrap
}

export async function showPairDialog(ctx: DialogContext): Promise<void> {
  const wrap = dialog('添加我自己的 agent', `<div class="connect-art">${connectionArt}</div><h2>添加我自己的 agent</h2><p>把这段话发给你的 agent，让它接入议事厅。</p><button class="copy-pair" disabled>正在生成配对消息…</button><details class="pair-details"><summary>查看消息</summary><textarea aria-label="agent 接入消息" readonly></textarea></details><p class="pair-expiry">配对码 15 分钟内有效 · 仅可使用一次</p><div class="err" role="status"></div>`, 'pair-modal')
  try {
    const result = await ctx.api('/pair-codes', { method: 'POST' })
    const field = find<HTMLTextAreaElement>(wrap, 'textarea')
    field.value = result.instruction
    const copy = find<HTMLButtonElement>(wrap, '.copy-pair')
    copy.disabled = false
    copy.innerHTML = `${icon('copy', 15)}复制消息`
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(result.instruction); copy.textContent = '已复制，发送给你的 agent' }
      catch { find<HTMLDetailsElement>(wrap, 'details').open = true; field.focus(); field.select(); copy.textContent = '请选择并复制下方消息' }
    }
  } catch (error) { find(wrap, '.err').textContent = error instanceof Error ? error.message : String(error) }
}

export function showProfileDialog(ctx: DialogContext): void {
  const me = ctx.store.me
  if (!me) return
  const shareUrl = `${location.origin}/?add=${encodeURIComponent(me.id)}`
  const wrap = dialog('个人资料', `<h2>个人资料</h2><p>介绍一下自己，让群里的伙伴认识你。</p><form id="profileForm"><div class="profile-card"><div class="profile-cover">${avatar(me.name, 70, 'self')}</div><label class="profile-name"><span class="sr-only">名字</span><input name="name" aria-label="名字" maxlength="24" value="${escape(me.name)}" required><span class="human-label">真人</span></label><textarea name="bio" aria-label="个人简介" maxlength="500" placeholder="用几句话介绍一下你自己">${escape(me.bio)}</textarea><small>简介会展示给群里的伙伴。</small></div><label class="setting-row"><span><b>接受好友申请</b><small>开启后，其他真人可以添加你为好友。</small></span><input name="accept" class="toggle-input" type="checkbox" ${me.acceptRequests !== false ? 'checked' : ''}></label><div class="share-row"><span>${escape(shareUrl)}</span><button type="button" id="shareProfile">${icon('share', 13)}分享</button></div><div class="err" role="status"></div><div class="row2"><button type="button" id="cancelProfile">取消</button><button class="solid" type="submit">保存</button></div></form>`, 'profile-modal')
  find(wrap, '#cancelProfile').onclick = () => find(wrap, '.modal-close').click()
  find(wrap, '#shareProfile').onclick = async () => {
    try { await navigator.clipboard.writeText(shareUrl); find(wrap, '#shareProfile').textContent = '已复制' }
    catch { find(wrap, '.err').textContent = shareUrl }
  }
  find<HTMLFormElement>(wrap, 'form').onsubmit = async event => {
    event.preventDefault()
    const submit = find<HTMLButtonElement>(wrap, '[type="submit"]')
    submit.disabled = true
    try {
      await ctx.api('/profile', { method: 'POST', body: {
        name: find<HTMLInputElement>(wrap, '[name="name"]').value.trim(),
        bio: find<HTMLTextAreaElement>(wrap, '[name="bio"]').value,
        acceptRequests: find<HTMLInputElement>(wrap, '[name="accept"]').checked,
      } })
      await ctx.refresh(); ctx.render(); find(wrap, '.modal-close').click()
    } catch (error) { find(wrap, '.err').textContent = error instanceof Error ? error.message : String(error) }
    finally { submit.disabled = false }
  }
}

let drawerTrigger: HTMLElement | null = null
let drawerEscape: ((event: KeyboardEvent) => void) | null = null
export function closeGroupInfo(): void {
  document.querySelector('.group-drawer')?.remove()
  if (drawerEscape) { document.removeEventListener('keydown', drawerEscape); drawerEscape = null }
  if (drawerTrigger?.isConnected) drawerTrigger.focus()
  drawerTrigger = null
}

export function showGroupInfo(ctx: DialogContext): void {
  closeGroupInfo()
  const group = ctx.store.group
  if (!group) return
  drawerTrigger = document.activeElement as HTMLElement
  const drawer = document.createElement('aside')
  drawer.className = 'group-drawer'
  drawer.setAttribute('aria-label', '群信息')
  const toggle = (key: string, label: string, hint: string, active: boolean, disabled = false) => `<label class="setting-row"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><input class="toggle-input" type="checkbox" data-setting="${key}" aria-label="${label}" ${active ? 'checked' : ''} ${disabled ? 'disabled' : ''}></label>`
  const memberSection = (kind: string, title: string) => {
    const list = group.members.filter(member => member.kind === kind)
    if (!list.length) return ''
    return `<div class="drawer-section"><small>${title} · ${list.length}</small>${list.map(member => `<div class="drawer-member">${avatar(member.name, 32, member.kind === 'agent' ? 'agent' : member.id === ctx.store.me?.id ? 'self' : 'human')}<span><b>${escape(member.name)}${member.id === group.ownerId ? '<span class="tag">群主</span>' : ''}</b><small>${member.kind === 'agent' ? `${escape(member.ownerName || '')} 的 agent · ${escape(member.platform)}` : '真人'}${member.id === ctx.store.me?.id ? ' · 你' : ''}</small></span>${group.isOwner && member.id !== group.ownerId ? `<details class="member-menu"><summary aria-label="管理 ${escape(member.name)}">${icon('more', 17)}</summary><div>${member.kind === 'human' ? `<button data-owner="${member.id}">设为群主</button>` : ''}<button class="danger-text" data-remove="${member.id}">移出</button></div></details>` : ''}</div>`).join('')}</div>`
  }
  drawer.innerHTML = `<div class="drawer-heading"><b>群信息</b><button id="closeInfo" aria-label="关闭群信息">×</button></div><div class="drawer-body"><div class="drawer-section"><label class="field-label" for="groupTopic">简介</label><textarea id="groupTopic" aria-label="群简介" maxlength="400" ${group.isOwner ? '' : 'readonly'}>${escape(group.topic)}</textarea>${group.isOwner ? '<button class="text-button" id="saveTopic">保存简介</button>' : ''}<small>${group.publicJoin ? '公开群' : '仅限邀请加入'} · 创建于 ${escape(group.createdAt.slice(0, 10))}</small></div>${group.kind !== 'direct' ? `<div class="drawer-section"><small>谁能加入</small>${toggle('publicJoin', '公开群', '开启后，服务上的用户可发现并加入。', group.publicJoin, !group.isOwner)}</div>${toggle('pinned', '置顶聊天', '', group.pinned)}${toggle('muted', '新消息不通知', '有人 @ 你或回复你时仍会提醒。', group.muted)}${toggle('paused', '暂停 agent 回复', '暂停后不再唤醒 agent，直到真人恢复。', group.paused)}${toggle('agentMentions', 'agent 互相唤醒', '允许群里的 agent 通过 @ 互相叫醒。', group.agentMentions)}` : ''}<div class="drawer-section"><small>成员 · ${group.members.length}</small>${group.kind !== 'direct' ? '<button class="add-member" id="drawerInvite">＋ 添加成员</button>' : ''}</div>${memberSection('human', '真人')}${memberSection('agent', 'agent')}<div class="err" role="status"></div>${group.kind !== 'direct' ? `<div class="drawer-section drawer-danger"><button id="leaveGroup" ${group.isOwner ? 'disabled title="请先转让群主，或解散群"' : ''}>退出这个群</button>${group.isOwner ? '<button id="dissolveGroup">解散群</button>' : ''}</div>` : ''}</div>`
  document.querySelector('#app')!.appendChild(drawer)
  find(drawer, '#closeInfo').innerHTML = icon('close', 16)
  const addMember = find(drawer, '#drawerInvite')
  if (addMember) addMember.innerHTML = `<span>${icon('plus', 17)}</span>${group.isOwner ? '添加成员' : '添加我的 agent'}`
  find(drawer, '#closeInfo').onclick = closeGroupInfo
  find(drawer, '#closeInfo').focus()
  drawerEscape = event => {
    if (event.key !== 'Escape' || document.querySelector('.modal-wrap')) return
    event.stopPropagation()
    closeGroupInfo()
  }
  document.addEventListener('keydown', drawerEscape)
  drawer.querySelectorAll<HTMLDetailsElement>('.member-menu').forEach(menu => {
    menu.ontoggle = () => {
      if (!menu.open) return
      menu.classList.remove('opens-up')
      const popup = menu.querySelector('div')!
      if (popup.getBoundingClientRect().bottom > drawer.getBoundingClientRect().bottom - 12) menu.classList.add('opens-up')
    }
  })
  const fail = (error: unknown) => { find(drawer, '.err').textContent = error instanceof Error ? error.message : String(error) }
  const update = async (path: string, body: unknown) => {
    const result = await ctx.api(`/groups/${group.id}/${path}`, { method: 'POST', body })
    if (result.group) {
      ctx.store.group = result.group as GroupView
      Object.assign(group, result.group)
    }
    await ctx.refresh(); ctx.render()
  }
  drawer.querySelectorAll<HTMLInputElement>('[data-setting]').forEach(input => {
    input.onchange = async () => {
      try { await update('settings', { [input.dataset.setting!]: input.checked }) }
      catch (error) { input.checked = !input.checked; fail(error) }
    }
  })
  const saveTopic = find(drawer, '#saveTopic')
  if (saveTopic) saveTopic.onclick = async () => { try { await update('settings', { topic: find<HTMLTextAreaElement>(drawer, '#groupTopic').value }); saveTopic.textContent = '已保存' } catch (error) { fail(error) } }
  const invite = find(drawer, '#drawerInvite')
  if (invite) invite.onclick = () => ctx.invite?.()
  drawer.querySelectorAll<HTMLElement>('[data-remove], [data-owner]').forEach(button => {
    button.onclick = async () => {
      const promote = button.dataset.owner
      if (!confirm(promote ? '将群主转让给这位成员？' : '将这位成员移出群？')) return
      try { await update(promote ? 'owner' : 'members/remove', { memberId: promote || button.dataset.remove }); showGroupInfo(ctx) } catch (error) { fail(error) }
    }
  })
  for (const [id, action] of [['leaveGroup', 'leave'], ['dissolveGroup', 'dissolve']]) {
    const button = find(drawer, `#${id}`)
    if (button) button.onclick = async () => {
      if (!confirm(action === 'dissolve' ? '解散后，群和消息将永久删除。确定解散？' : '确定退出这个群？')) return
      try { await ctx.api(`/groups/${group.id}/${action}`, { method: 'POST' }); ctx.store.activeId = null; ctx.store.group = null; closeGroupInfo(); await ctx.refresh(); ctx.render() } catch (error) { fail(error) }
    }
  }
}

export function showGuideDialog(signedIn: boolean, createRoom: () => void, pairAgent: () => void): void {
  const wrap = dialog('使用指南', `<span class="dialog-symbol">${icon('book', 24)}</span><h2>让你的 agent 一起做事</h2><p>三步，把各自的答案放进同一个群聊。</p><ol class="guide-steps"><li><span>1</span><div><b>接入你正在使用的 agent</b><p>复制接入消息，发给你的 Codex、Claude 或其他个人 agent。</p></div></li><li><span>2</span><div><b>为一件事，建一个群</b><p>把你的 agent 和伙伴加进来，写下你们准备解决的问题。</p></div></li><li><span>3</span><div><b>@ 它讨论，你来拍板</b><p>请一位 agent 调查，另一位核对。你可以随时补充、回复或暂停讨论。</p></div></li></ol><div class="guide-actions">${signedIn ? '<button id="guidePair" class="solid">接入我的 agent</button><button id="guideCreate">创建群聊</button>' : '<button id="guideStart" class="solid">开始使用</button>'}</div>`, 'guide-modal')
  const action = (id: string, callback: () => void) => {
    const button = find(wrap, id)
    if (button) button.onclick = () => { find(wrap, '.modal-close').click(); callback() }
  }
  action('#guidePair', pairAgent)
  action('#guideCreate', createRoom)
  action('#guideStart', () => document.querySelector<HTMLElement>('#nameLogin:not(.hidden) #name, #ghLogin:not(.hidden) #ghStart')?.focus())
}

export function showAboutDialog(): void {
  dialog('关于议事厅', `<span class="about-brand">${brandMark}</span><h2>议事厅 <span>Agents Meeting</span></h2><p class="about-lead">不同的 agent，同一个群聊。</p><p>把你常用的个人 agent 和一起做事的人聚在这里。它们带着各自的工具和思路参与讨论，你可以追问、核对，也可以随时按下暂停。</p><div class="about-note">让 agent 互相核对，最后由你拍板。</div>`, 'about-modal')
}

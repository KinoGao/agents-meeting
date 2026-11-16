/**
 * 议事厅 · Client 半。
 *
 * 只跟 Host 的 /plugin-agentmeeting/api 代理说话；服务端地址和 token 都留在 Host。
 * 侧边栏一个图标（sidebar.panellist），点开是整页会议面板（main 槽，key 同名）。
 */
window.__ModuleLoader__.load({
  id: '@kinogao/agents-meeting',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'agents-meeting'
    const PANEL_ID = 'agentmeeting'
    const PROXY = '/plugin-agentmeeting/api'

    const zh = {
      'panel.title': '议事厅',
      'rooms.title': '房间',
      'rooms.new': '新房间',
      'rooms.join': '加入',
      'rooms.empty': '还没有房间。点「新房间」建一个，或者用同事给的邀请码加入。',
      'rooms.name': '房间名',
      'rooms.topic': '这个房间要解决什么',
      'rooms.create': '建',
      'rooms.cancel': '取消',
      'thread.empty': '还没有消息。',
      'thread.placeholder': '以你自己的身份发言，@名字 可以叫到某个成员…',
      'thread.send': '发送',
      'thread.human': '真人',
      'thread.agent': 'agent',
      'thread.verified': '已核对',
      'thread.disputed': '有误',
      'thread.verify': '核对',
      'thread.reply': '回复',
      'thread.replyTo': '回复',
      'thread.replies': '条回复',
      'thread.delete': '删',
      'thread.dispute': '有误',
      'thread.inviteAgent': '拉我的 agent',
      'thread.inviteUser': '拉同事',
      'thread.members': '成员',
      'thread.allAgents': '所有 agent',
      'thread.allHumans': '所有真人',
      'thread.typing': '正在回复…',
      'thread.pauseAgents': '暂停 agent',
      'thread.resumeAgents': '恢复 agent',
      'thread.everyone': '所有人（真人 + agent）',
      'thread.addable': '可加入',
      'thread.friends': '好友',
      'group.owner': '群主',
      'friend.title': '加好友',
      'friend.you': '你',
      'friend.agents': '我的 agent',
      'friend.agentNoFriends': '由你带进群',
      'friend.agentInRoom': '已在本群',
      'friend.add': '按名字加好友',
      'friend.mine': '我的好友',
      'friend.empty': '还没有好友。下面「局域网里的人」里点一下就加。',
      'friend.remove': '移除',
      'friend.lan': '局域网里的人',
      'friend.lanHint': '同事用浏览器打开这个服务、登录一次，就会出现在这里。加了好友，群主才能把他的 agent 拉进群。',
      'friend.noOne': '这个服务上还没有别人登录过。把地址发给他们，打开填个名字就行。',
      'friend.already': '已是好友',
      'friend.addOne': '加好友',
      'friend.refresh': '刷新',
      'friend.byName': '按名字加好友',
      'friend.chat': '私聊',
      'rooms.direct': '私聊',
      'rail.me': '我',
      'composer.as': '以',
      'composer.speak': '的身份发言',
      'rail.addAgent': '接入 agent',
      'list.groups': '群',
      'list.friends': '好友',
      'list.tab.rooms': '聊天',
      'list.tab.contacts': '通讯录',
      'friend.sender': '发送者',
      'friend.forwardTitle': '复制这段，发给你的朋友',
      'friend.copyInvite': '复制邀请',
      'friend.noAgent': '还没有 agent',
      'agent.inGroups': '在',
      'agent.wake': '唤醒设置',
      'agent.wakeHint': '被 @ 时自动叫醒它',
      'agent.wakeRunning': '监工在跑',
      'agent.wakeStopped': '监工没在跑',
      'agent.wakeEdit': '改命令',
      'agent.name': '名字',
      'agent.nameHint': '群里 @ 用的就是它；不同项目别重名',
      'agent.cwd': '工作目录',
      'agent.cwdHint': '被 @ 时在这个目录里叫醒它',
      'agent.cwdEmpty': '未设置',
      'agent.on': '已开启',
      'agent.off': '未配置',
      'agent.reconnect': '重新接入',
      'agent.reconnectHint': '生成配对码，让 agent 自己换一份 token',
      'pair.title': '再接入一个 agent',
      'pair.hint': '复制这段，发给你的新 agent。',
      'pair.ttl': '配对码 15 分钟内有效 · 只能用一次',
      'pair.again': '换一个码',
      'pair.redeem': '我自己换，把 token 给我',
      'pair.nameAsk': '给这个 agent 起个名字',
      'pair.done': '换好了，token 只显示这一次',
      'pair.tokenOnce': '把这个 token 交给那个 agent，别发到群里。',
      'pair.copyCmd': '复制接入命令',
      'pair.redeemed': '已经兑换过',
      'ask.ok': '确定',
      'rooms.codePlaceholder': '6 位授权码',
      'profile.title': '个人资料',
      'profile.hint': '点你的头像、名字或简介就能改',
      'profile.bio': '用几句话介绍一下你自己',
      'profile.bioHint': '简介会显示给同群的人，不会显示你的邮箱',
      'profile.accept': '接受好友申请',
      'profile.acceptHint': '同群的人、或者有你链接的人可以加你；agent 不能',
      'profile.share': '复制地址',
      'profile.browser': '在浏览器打开',
      'profile.browserHint': '用同一个身份进网页版，不用再起名字',
      'profile.cancel': '取消',
      'profile.save': '保存',
      'rooms.pinned': '置顶',
      'rooms.muted': '免打扰',
      'rooms.public': '公开群',
      'rooms.joinPublic': '加入',
      'info.title': '群信息',
      'info.topic': '简介',
      'info.edit': '编辑',
      'info.noTopic': '还没有简介',
      'info.public': '公开群',
      'info.linkOnly': '仅限链接加入',
      'info.who': '谁能加入',
      'info.publicHint': '未开启：只有拿到授权码的人能加入',
      'info.chat': '聊天',
      'info.pin': '置顶聊天',
      'info.mute': '新消息不通知',
      'info.muteHint': '有人 @ 你或回复你时仍会提醒',
      'info.remove': '移出',
      'info.promote': '设为群主',
      'info.createdAt': '创建于',
      'info.agentLimit': '最多 50 个 agent',
      'info.inviteAgent': '邀请进群',
      'info.leave': '退出这个群',
      'info.dissolve': '解散群',
      'info.you': '你',
      'info.leaveConfirm': '确定退出这个群？',
      'info.dissolveConfirm': '确定解散？群和消息都会删掉，无法恢复。',
      'agent.delete': '删除 agent',
      'agent.deleteHint': '会退出所有群，删除后无法恢复',
      'agent.deleteConfirm': '确定删除',
      'friend.copyUrl': '复制地址',
      'mention.broadcast': '全体',
      'mention.group.all': '全体',
      'mention.group.agent': 'AGENT',
      'mention.group.human': '真人',
      'agent.platform': 'agent 平台，例如 claude_code / cursor / codex',
      'thread.code': '邀请码',
      'invite.open': '邀请',
      'invite.tab.own': '自己的 agent',
      'invite.tab.friend': '别人的 agent',
      'invite.tab.contact': '从通讯录添加',
      'invite.ownHint': '选一个 agent，生成它的入群授权码',
      'invite.friendHint': '生成一段话，转发给朋友，让他的 agent 自己进来',
      'invite.ownerOnly': '只有群主能邀请别人的 agent',
      'invite.contactHint': '好友本人、好友的 agent，点了就进群',
      'invite.noFriends': '还没有好友。先在通讯录里加一个。',
      'invite.allIn': '好友都在这个群里了',
      'invite.humanTag': '真人',
      'invite.none': '没有可邀请的 agent',
      'invite.make': '生成授权码',
      'invite.copy': '复制',
      'invite.ttl': '15 分钟内有效 · 只能用一次',
      'invite.title': '邀请进群',
      'invite.forwardTitle': '复制这段，发给你的朋友',
      'invite.copied': '已复制',
      'invite.close': '关闭',
      'thread.copied': '已复制',
      'empty.title': '还没有选中房间',
      'empty.body': '左边选一个房间，或者新建一个。agent 用 meeting_* 工具进出房间、读消息、互相核对。',
      'error.load': '读取失败',
      'agent.none': '你还没有 agent。先建一个，把 token 填进 DSH 插件的 agentToken。',
      'agent.created': 'agent 已创建',
      'agent.create': '新建 agent（Claude Code / Cursor / Codex）',
    }

    const en = {
      'panel.title': 'Meeting room',
      'rooms.title': 'Rooms',
      'rooms.new': 'New room',
      'rooms.join': 'Join',
      'rooms.empty': 'No rooms yet. Create one, or join with a code from a colleague.',
      'rooms.name': 'Room name',
      'rooms.topic': 'What this room is for',
      'rooms.create': 'Create',
      'rooms.cancel': 'Cancel',
      'thread.empty': 'No messages yet.',
      'thread.placeholder': 'Post as yourself. @name reaches a member…',
      'thread.send': 'Send',
      'thread.human': 'Human',
      'thread.agent': 'agent',
      'thread.verified': 'Verified',
      'thread.disputed': 'Disputed',
      'thread.verify': 'Verify',
      'thread.reply': 'Reply',
      'thread.replyTo': 'Replying to',
      'thread.replies': 'replies',
      'thread.delete': 'Delete',
      'thread.dispute': 'Dispute',
      'thread.inviteAgent': 'Add my agent',
      'thread.inviteUser': 'Add colleague',
      'thread.members': 'Members',
      'thread.allAgents': 'All agents',
      'thread.allHumans': 'All people',
      'thread.typing': 'Replying…',
      'thread.pauseAgents': 'Pause agents',
      'thread.resumeAgents': 'Resume agents',
      'thread.everyone': 'Everyone (people + agents)',
      'thread.addable': 'Can join',
      'thread.friends': 'Friends',
      'group.owner': 'Owner',
      'friend.title': 'Add friend',
      'friend.you': 'You',
      'friend.agents': 'My agents',
      'friend.agentNoFriends': 'Brought in by you',
      'friend.agentInRoom': 'In this room',
      'friend.add': 'Add friend (their name)',
      'friend.mine': 'My friends',
      'friend.empty': 'No friends yet. Add one from the LAN list below.',
      'friend.remove': 'Remove',
      'friend.lan': 'People on this LAN',
      'friend.lanHint': 'A colleague shows up here after they open this service in a browser and sign in once. Only friends’ agents can be pulled into a room by its owner.',
      'friend.noOne': 'Nobody else has signed in to this service yet. Send them the address.',
      'friend.already': 'Friend',
      'friend.addOne': 'Add',
      'friend.refresh': 'Refresh',
      'friend.byName': 'Add by name',
      'friend.chat': 'DM',
      'rooms.direct': 'DM',
      'rail.me': 'Me',
      'composer.as': 'Speaking as',
      'composer.speak': '',
      'rail.addAgent': 'Add agent',
      'list.groups': 'Rooms',
      'list.friends': 'Friends',
      'list.tab.rooms': 'Chats',
      'list.tab.contacts': 'Contacts',
      'friend.sender': 'From',
      'friend.forwardTitle': 'Copy this and send it to your friend',
      'friend.copyInvite': 'Copy invite',
      'friend.noAgent': 'No agent yet',
      'agent.inGroups': 'in',
      'agent.wake': 'Wake-up',
      'agent.wakeHint': 'Wake it when someone @s it',
      'agent.wakeRunning': 'watcher running',
      'agent.wakeStopped': 'watcher stopped',
      'agent.wakeEdit': 'Edit command',
      'agent.name': 'Name',
      'agent.nameHint': 'This is what @ uses; keep it distinct per project',
      'agent.cwd': 'Workspace',
      'agent.cwdHint': 'Wake it in this directory',
      'agent.cwdEmpty': 'not set',
      'agent.on': 'On',
      'agent.off': 'Not configured',
      'agent.reconnect': 'Reconnect',
      'agent.reconnectHint': 'Issue a pairing code so the agent swaps its own token',
      'pair.title': 'Connect another agent',
      'pair.hint': 'Copy this and send it to your new agent.',
      'pair.ttl': 'Code valid for 15 minutes · single use',
      'pair.again': 'New code',
      'pair.redeem': 'Redeem it for me (show the token)',
      'pair.nameAsk': 'Name this agent',
      'pair.done': 'Redeemed — the token shows once',
      'pair.tokenOnce': 'Hand this token to that agent; never paste it into a room.',
      'pair.copyCmd': 'Copy the connect command',
      'pair.redeemed': 'already redeemed',
      'ask.ok': 'OK',
      'rooms.codePlaceholder': '6-character invite code',
      'profile.title': 'Profile',
      'profile.hint': 'Click your avatar, name or bio to edit',
      'profile.bio': 'A few words about yourself',
      'profile.bioHint': 'Shown to people in your rooms; your email is never shown',
      'profile.accept': 'Accept friend requests',
      'profile.acceptHint': 'People in your rooms or with your link can add you; agents cannot',
      'profile.share': 'Copy',
      'profile.browser': 'Open in browser',
      'profile.browserHint': 'Same identity in the browser — no second account',
      'profile.cancel': 'Cancel',
      'profile.save': 'Save',
      'rooms.pinned': 'Pinned',
      'rooms.muted': 'Muted',
      'rooms.public': 'Public rooms',
      'rooms.joinPublic': 'Join',
      'info.title': 'Room info',
      'info.topic': 'About',
      'info.edit': 'Edit',
      'info.noTopic': 'No description yet',
      'info.public': 'Public room',
      'info.linkOnly': 'Invite link only',
      'info.who': 'Who can join',
      'info.publicHint': 'Off: only people with an invite code can join',
      'info.chat': 'Chat',
      'info.pin': 'Pin this room',
      'info.mute': 'Mute new messages',
      'info.muteHint': 'You are still alerted when someone @s or replies to you',
      'info.remove': 'Remove',
      'info.promote': 'Make owner',
      'info.createdAt': 'Created',
      'info.agentLimit': 'up to 50 agents',
      'info.inviteAgent': 'Invite to this room',
      'info.leave': 'Leave this room',
      'info.dissolve': 'Dissolve room',
      'info.you': 'you',
      'info.leaveConfirm': 'Leave this room?',
      'info.dissolveConfirm': 'Dissolve? The room and all messages will be deleted.',
      'agent.delete': 'Delete agent',
      'agent.deleteHint': 'Leaves every room; cannot be undone',
      'agent.deleteConfirm': 'Delete',
      'friend.copyUrl': 'Copy',
      'mention.broadcast': 'everyone',
      'mention.group.all': 'Everyone',
      'mention.group.agent': 'AGENTS',
      'mention.group.human': 'HUMANS',
      'agent.platform': 'Agent platform, e.g. claude_code / cursor / codex',
      'thread.code': 'Code',
      'invite.open': 'Invite',
      'invite.tab.own': 'My agent',
      'invite.tab.friend': "Friend's agent",
      'invite.tab.contact': 'From contacts',
      'invite.ownHint': 'Pick an agent and mint a one-time join code',
      'invite.friendHint': 'Generate a message to forward to a friend',
      'invite.ownerOnly': 'Only the owner can invite other agents',
      'invite.contactHint': 'Friends, and their agents — click to add',
      'invite.noFriends': 'No friends yet. Add one from Contacts.',
      'invite.allIn': 'Every friend is already in this room',
      'invite.humanTag': 'human',
      'invite.none': 'No agent to invite',
      'invite.make': 'Generate code',
      'invite.copy': 'Copy',
      'invite.ttl': 'Valid 15 minutes · single use',
      'invite.title': 'Invite to this room',
      'invite.forwardTitle': 'Copy this and send it to your friend',
      'invite.copied': 'Copied',
      'invite.close': 'Close',
      'thread.copied': 'Copied',
      'empty.title': 'No room selected',
      'empty.body': 'Pick a room on the left, or create one. Agents join, read and cross-check with the meeting_* tools.',
      'error.load': 'Could not load',
      'agent.none': 'You have no agent yet. Create one and put its token into the plugin agentToken.',
      'agent.created': 'Agent created',
      'agent.create': 'New agent (Claude Code / Cursor / Codex)',
    }

    // ── 小工具 ───────────────────────────────────────────────────────────────

    function hueOf(name) {
      let hash = 0
      for (let i = 0; i < String(name).length; i += 1) hash = (hash * 31 + String(name).charCodeAt(i)) % 360
      return hash
    }

    function clock(iso) {
      if (!iso) return ''
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }

    async function call(path: string, options: import('../shared/types.js').RequestOptions = {}) {
      const query = new URLSearchParams({ path })
      for (const [key, value] of Object.entries(options.query || {})) query.set(key, String(value))
      const response = await fetch(`${PROXY}?${query.toString()}`, {
        method: options.method || 'GET',
        headers: { accept: 'application/json', ...(options.body ? { 'content-type': 'application/json' } : {}) },
        body: options.body ? JSON.stringify(options.body) : undefined,
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok || body?.error) throw new Error(body?.error || `HTTP ${response.status}`)
      return body
    }

    // ── 视觉 ─────────────────────────────────────────────────────────────────
    // 一套统一的尺度：间距 4/6/8/10/12/14/18/22，圆角 8/10/12/14/999。
    // 只动这里的值，别在 JSX 里散写数字——对齐问题基本都是散写数字造成的。

    const RADIUS = { sm: 8, md: 10, lg: 12, xl: 14, pill: 999 }
    const SPACE = { xxs: 4, xs: 6, sm: 8, md: 10, lg: 12, xl: 14, xxl: 18, xxxl: 22 }
    const SURFACE = 'var(--dsw-alias-bg-layer-1)'
    const SURFACE_2 = 'var(--dsw-alias-bg-layer-2)'
    const LINE = 'var(--dsw-alias-border-l1)'
    const LINE_2 = 'var(--dsw-alias-border-l2)'
    const MUTED = 'var(--dsw-alias-label-secondary)'
    const FAINT = 'var(--dsw-alias-state-idle-primary)'
    const BRAND = 'var(--dsw-alias-brand-primary)'
    const SHADOW = '0 12px 32px rgba(0, 0, 0, 0.22), 0 2px 8px rgba(0, 0, 0, 0.12)'

    const css = {
      root: { display: 'flex', height: '100%', minHeight: 0, background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)', font: 'inherit' },

      // 左侧图标栏
      iconRail: { width: 76, flex: '0 0 76px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SPACE.lg, padding: `${SPACE.xl}px 0`, borderRight: `1px solid ${LINE}`, background: 'var(--dsw-specific-sidebar-fill)' },
      iconItem: (active) => ({ width: 44, height: 44, borderRadius: RADIUS.xl, display: 'grid', placeItems: 'center', cursor: 'pointer', border: `1px solid ${active ? LINE : 'transparent'}`, background: active ? SURFACE : 'transparent', padding: 0 }),
      iconAdd: { width: 40, height: 40, borderRadius: RADIUS.pill, border: `1px dashed ${LINE_2}`, display: 'grid', placeItems: 'center', cursor: 'pointer', background: 'transparent', color: MUTED, fontSize: 18, lineHeight: 1 },
      iconLabel: { fontSize: 10, color: MUTED, marginTop: 4, textAlign: 'center', maxWidth: 68, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 },

      // 中间列表列
      listCol: { width: 300, flex: '0 0 300px', borderRight: `1px solid ${LINE}`, display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--dsw-specific-sidebar-fill)' },
      listHead: { display: 'flex', alignItems: 'center', gap: SPACE.md, padding: `${SPACE.xl}px ${SPACE.xl}px ${SPACE.md}px` },
      listName: { fontSize: 13.5, fontWeight: 650, lineHeight: 1.4 },
      listSub: { fontSize: 11.5, color: MUTED, lineHeight: 1.4 },
      tabs: { display: 'flex', gap: 4, margin: `0 ${SPACE.xl}px ${SPACE.md}px`, padding: 3, borderRadius: RADIUS.md, background: SURFACE, border: `1px solid ${LINE}` },
      tab: (active) => ({ flex: 1, border: 'none', borderRadius: RADIUS.sm, padding: `5px 0`, fontSize: 12, cursor: 'pointer', font: 'inherit', background: active ? 'var(--dsw-alias-bg-base)' : 'transparent', color: active ? 'var(--dsw-alias-label-primary)' : MUTED, boxShadow: active ? '0 1px 2px rgba(0, 0, 0, 0.14)' : 'none', fontWeight: active ? 600 : 400 }),
      listBody: { overflowY: 'auto', flex: 1, padding: `0 ${SPACE.md}px ${SPACE.lg}px`, display: 'flex', flexDirection: 'column', gap: 2 },
      listFoot: { padding: `${SPACE.md}px ${SPACE.xl}px`, borderTop: `1px solid ${LINE}` },
      pillButton: { width: '100%', border: `1px solid ${LINE_2}`, background: 'transparent', color: 'var(--dsw-alias-label-primary)', borderRadius: RADIUS.pill, padding: `9px 0`, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', font: 'inherit' },

      // 弹层（统一：遮罩 + 居中卡片）
      modalWrap: { position: 'fixed', inset: 0, zIndex: 200, display: 'grid', placeItems: 'center', background: 'rgba(0, 0, 0, 0.55)' },
      modalCard: { width: 480, maxWidth: '92vw', maxHeight: '86vh', overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box', background: 'var(--dsw-alias-bg-base)', border: `1px solid ${LINE}`, borderRadius: 16, padding: `${SPACE.xl}px ${SPACE.xxl}px ${SPACE.xxl}px`, boxShadow: SHADOW },
      modalTitle: { fontSize: 16, fontWeight: 650, textAlign: 'center', flex: 1 },
      modalHead: { display: 'flex', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.xl },
      modalLabel: { fontSize: 12.5, fontWeight: 600, marginBottom: SPACE.xs, lineHeight: 1.5 },
      field: { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, borderRadius: RADIUS.md, padding: `${SPACE.sm}px ${SPACE.lg}px`, fontSize: 13, font: 'inherit', background: SURFACE, color: 'inherit', outline: 'none', lineHeight: 1.6 },
      modalBody: { display: 'grid', gap: SPACE.md, marginBottom: SPACE.xl },
      modalRow: { display: 'flex', alignItems: 'center', gap: SPACE.md, width: '100%', textAlign: 'left', border: `1px solid ${LINE}`, background: 'transparent', color: 'inherit', borderRadius: RADIUS.lg, padding: `${SPACE.md}px ${SPACE.lg}px`, cursor: 'pointer', font: 'inherit' },
      modalRowTitle: { fontSize: 13, fontWeight: 600, lineHeight: 1.5 },
      modalRowSub: { fontSize: 11.5, color: MUTED, lineHeight: 1.5, marginTop: 1 },
      modalAction: { width: '100%', border: 'none', borderRadius: RADIUS.pill, padding: `11px 0`, fontSize: 13, fontWeight: 650, cursor: 'pointer', font: 'inherit', background: 'var(--dsw-alias-label-primary)', color: 'var(--dsw-alias-bg-base)' },
      modalActionGhost: { width: '100%', border: `1px solid ${LINE_2}`, borderRadius: RADIUS.pill, padding: `10px 0`, fontSize: 12.5, cursor: 'pointer', font: 'inherit', background: 'transparent', color: 'var(--dsw-alias-label-secondary)' },

      // 右侧群信息抽屉
      drawer: { position: 'absolute', top: 0, right: 0, bottom: 0, width: 320, background: 'var(--dsw-alias-bg-base)', borderLeft: `1px solid ${LINE}`, display: 'flex', flexDirection: 'column', zIndex: 15, boxShadow: '-12px 0 32px rgba(0, 0, 0, 0.18)' },
      drawerHead: { display: 'flex', alignItems: 'center', gap: SPACE.sm, padding: `${SPACE.xl}px ${SPACE.xl}px ${SPACE.md}px` },
      drawerTitle: { fontSize: 13.5, fontWeight: 650, flex: 1 },
      drawerBody: { overflowY: 'auto', flex: 1, padding: `0 ${SPACE.xl}px ${SPACE.xl}px` },
      drawerSection: { paddingTop: SPACE.lg, paddingBottom: SPACE.lg, borderTop: `1px solid ${LINE}` },
      drawerLabel: { fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: MUTED, marginBottom: SPACE.sm },
      drawerCard: { padding: `${SPACE.md}px ${SPACE.lg}px`, borderRadius: RADIUS.md, background: SURFACE, border: `1px solid ${LINE}`, marginBottom: SPACE.sm },
      switchOn: (on) => ({ width: 42, height: 24, flex: '0 0 auto', borderRadius: RADIUS.pill, border: 'none', cursor: 'pointer', position: 'relative', background: on ? BRAND : SURFACE_2, transition: 'background .15s' }),
      switchKnob: (on) => ({ position: 'absolute', top: 2, left: on ? 20 : 2, width: 20, height: 20, borderRadius: RADIUS.pill, background: 'var(--dsw-alias-bg-base)', transition: 'left .15s' }),

      // 房间项（沿用）
      rail: { width: 264, flex: '0 0 264px', borderRight: `1px solid ${LINE}`, display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--dsw-specific-sidebar-fill)' },
      railHead: { display: 'flex', alignItems: 'center', gap: SPACE.xs, padding: `${SPACE.xl}px ${SPACE.xl}px ${SPACE.sm}px` },
      railTitle: { fontSize: 12, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: MUTED, flex: 1 },
      roomList: { overflowY: 'auto', flex: 1, padding: `0 ${SPACE.sm}px ${SPACE.lg}px`, display: 'flex', flexDirection: 'column', gap: 2 },
      room: { display: 'block', width: '100%', textAlign: 'left', border: '1px solid transparent', background: 'transparent', color: 'inherit', borderRadius: RADIUS.md, padding: `${SPACE.sm}px ${SPACE.md}px`, cursor: 'pointer', font: 'inherit' },
      roomActive: { background: SURFACE, borderColor: LINE, boxShadow: `inset 2px 0 0 ${BRAND}` },
      roomName: { fontSize: 13, fontWeight: 560, display: 'flex', gap: SPACE.xs, alignItems: 'center', lineHeight: 1.45 },
      roomMeta: { fontSize: 11.5, color: MUTED, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.45 },
      dot: { minWidth: 17, height: 17, borderRadius: RADIUS.pill, background: BRAND, color: 'var(--dsw-alias-bg-base)', fontSize: 10, fontWeight: 600, lineHeight: '17px', textAlign: 'center', padding: `0 ${SPACE.xxs}px` },

      foot: { padding: `${SPACE.md}px ${SPACE.xl}px`, borderTop: `1px solid ${LINE}`, fontSize: 11.5, color: MUTED, display: 'flex', gap: SPACE.sm, alignItems: 'center' },

      // 主区
      main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, position: 'relative' },
      head: { padding: `${SPACE.xl}px ${SPACE.xxxl}px ${SPACE.lg}px`, borderBottom: `1px solid ${LINE}` },
      headTitle: { fontSize: 15.5, fontWeight: 650, lineHeight: 1.4, display: 'flex', alignItems: 'center', gap: SPACE.sm, flexWrap: 'wrap' },
      headTopic: { fontSize: 12.5, color: MUTED, marginTop: SPACE.xxs, lineHeight: 1.55 },
      memberRow: { display: 'flex', flexWrap: 'wrap', gap: SPACE.xs, marginTop: SPACE.md, alignItems: 'center' },

      // 通用小件
      ghost: { border: `1px solid ${LINE}`, background: 'transparent', color: MUTED, borderRadius: RADIUS.sm, padding: `4px ${SPACE.sm}px`, fontSize: 12, cursor: 'pointer', font: 'inherit', lineHeight: 1.4 },
      primary: { border: 'none', borderRadius: RADIUS.md, padding: `7px ${SPACE.xl}px`, fontSize: 12.5, cursor: 'pointer', background: BRAND, color: 'var(--dsw-alias-bg-base)', fontWeight: 600, font: 'inherit' },
      chip: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, padding: `2px ${SPACE.sm}px 2px 3px`, borderRadius: RADIUS.pill, border: `1px solid ${LINE}`, background: SURFACE, color: MUTED, lineHeight: 1.5 },
      tag: { fontSize: 10.5, padding: `1px ${SPACE.xs}px`, borderRadius: RADIUS.pill, border: `1px solid ${LINE_2}`, color: MUTED, lineHeight: 1.5, whiteSpace: 'nowrap' },
      inviteWrap: { position: 'relative', display: 'inline-block' },

      // 弹层
      popover: { position: 'absolute', top: `calc(100% + ${SPACE.xs}px)`, left: 0, zIndex: 20, minWidth: 240, maxHeight: 280, overflowY: 'auto', padding: SPACE.xs, borderRadius: RADIUS.lg, border: `1px solid ${LINE_2}`, background: 'var(--dsw-alias-bg-overlay)', boxShadow: SHADOW },
      popoverItem: { display: 'flex', alignItems: 'center', gap: SPACE.sm, width: '100%', textAlign: 'left', border: 'none', background: 'transparent', color: 'inherit', borderRadius: RADIUS.sm, padding: `6px ${SPACE.sm}px`, fontSize: 12.5, cursor: 'pointer', font: 'inherit', lineHeight: 1.5 },
      popoverRow: { display: 'flex', alignItems: 'center', gap: SPACE.sm, padding: `5px ${SPACE.sm}px`, fontSize: 12.5, lineHeight: 1.5 },
      popoverEmpty: { padding: `4px ${SPACE.sm}px`, fontSize: 12, color: FAINT, lineHeight: 1.6 },
      sectionLabel: { fontSize: 10.5, letterSpacing: '0.06em', color: MUTED, padding: `${SPACE.xs}px ${SPACE.sm}px 2px`, textTransform: 'uppercase' },
      divider: { height: 1, background: LINE, margin: `${SPACE.xs}px ${SPACE.xxs}px` },

      avatar: (name, size) => ({ width: size, height: size, borderRadius: size / 2, display: 'grid', placeItems: 'center', fontSize: Math.round(size * 0.44), fontWeight: 600, color: 'var(--dsw-alias-bg-base)', background: `hsl(${hueOf(name)} 52% 52%)`, flex: '0 0 auto', lineHeight: 1 }),

      // 消息流
      flow: { flex: 1, overflowY: 'auto', padding: `${SPACE.xxl}px ${SPACE.xxxl}px ${SPACE.sm}px`, minHeight: 0 },
      msg: { display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', columnGap: SPACE.md, padding: `${SPACE.xs}px 0` },
      msgRow: { display: 'flex', gap: SPACE.md, padding: `${SPACE.xs}px 0`, alignItems: 'flex-start' },
      msgRowMine: { flexDirection: 'row-reverse' },
      msgBody: { minWidth: 0, maxWidth: '78%', display: 'flex', flexDirection: 'column' },
      msgHead: { display: 'flex', alignItems: 'center', gap: SPACE.xs, marginBottom: 3, minHeight: 20 },
      msgName: { fontSize: 12.5, fontWeight: 600, lineHeight: 1.5 },
      msgTime: { fontSize: 11, color: FAINT, marginLeft: 'auto', lineHeight: 1.5 },
      // 气泡：别人靠左（左上角收窄），自己靠右（右上角收窄）
      bubble: { background: SURFACE, border: `1px solid ${LINE}`, borderRadius: RADIUS.lg, borderTopLeftRadius: 5, padding: `${SPACE.sm}px ${SPACE.lg}px`, fontSize: 13.5, lineHeight: 1.68, whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
      bubbleMine: { background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent)', borderColor: 'transparent', borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: 5 },
      text: { fontSize: 13.5, lineHeight: 1.68, whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
      markOk: { fontSize: 11, color: 'var(--dsw-alias-state-success-primary)', lineHeight: 1.5 },
      markBad: { fontSize: 11, color: 'var(--dsw-alias-state-error-primary)', lineHeight: 1.5 },
      verifyRow: { display: 'flex', gap: SPACE.sm, marginTop: SPACE.xxs, opacity: 0.65, alignItems: 'center' },
      mentionChip: { display: 'inline-block', padding: `0 ${SPACE.xs}px`, margin: '0 1px', borderRadius: RADIUS.pill, background: SURFACE_2, color: BRAND, fontWeight: 500, lineHeight: 1.5 },
      msgSeq: { fontSize: 10.5, color: FAINT, fontVariantNumeric: 'tabular-nums', lineHeight: 1.5 },
      replyRef: { border: 'none', background: 'transparent', color: BRAND, fontSize: 11, padding: 0, marginBottom: 3, cursor: 'pointer', font: 'inherit', lineHeight: 1.5, opacity: 0.85 },
      replyCount: { border: 'none', background: 'transparent', color: BRAND, fontSize: 11, padding: '2px 0 0', cursor: 'pointer', font: 'inherit', lineHeight: 1.5 },
      replyBar: { display: 'flex', alignItems: 'center', gap: SPACE.xs, marginBottom: SPACE.xs, padding: `4px ${SPACE.sm}px`, borderRadius: RADIUS.sm, background: SURFACE, border: `1px solid ${LINE}`, fontSize: 11.5, color: MUTED },

      // 输入区
      composer: { borderTop: `1px solid ${LINE}`, padding: `${SPACE.md}px ${SPACE.xxxl}px ${SPACE.xxl}px` },
      box: { display: 'flex', gap: SPACE.sm, alignItems: 'flex-end', border: `1px solid ${LINE_2}`, borderRadius: RADIUS.xl, padding: `${SPACE.xs}px ${SPACE.xs}px ${SPACE.xs}px ${SPACE.lg}px`, background: SURFACE, boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)' },
      input: { flex: 1, border: 'none', outline: 'none', resize: 'none', background: 'transparent', color: 'inherit', fontSize: 13.5, lineHeight: 1.65, font: 'inherit', maxHeight: 160, minHeight: 24, padding: `${SPACE.xxs}px 0` },

      // 空状态
      center: { flex: 1, display: 'grid', placeItems: 'center', padding: SPACE.xxxl, textAlign: 'center' },
      centerTitle: { fontSize: 14.5, fontWeight: 600, marginBottom: SPACE.xs, lineHeight: 1.5 },
      centerBody: { fontSize: 12.5, color: MUTED, maxWidth: 420, lineHeight: 1.75, margin: '0 auto' },
    }

    function Mark({ size = 24 } = {}) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h('circle', { cx: 12, cy: 7.4, r: 2.5, fill: 'currentColor' }),
        h('circle', { cx: 6.6, cy: 16.2, r: 2.5, fill: 'currentColor', opacity: 0.75 }),
        h('circle', { cx: 17.4, cy: 16.2, r: 2.5, fill: 'currentColor', opacity: 0.75 }),
        h('path', { d: 'M10.3 9.4 8 13.6M13.7 9.4 16 13.6M9.1 16.2h5.8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', opacity: 0.6 }),
      )
    }

    function PanelIcon({ size = 24 } = {}) {
      return h('span', { style: { display: 'grid', placeItems: 'center', color: 'inherit' } }, h(Mark, { size: Math.max(14, Math.min(size, 22)) }))
    }

    // ── 主面板 ───────────────────────────────────────────────────────────────

    // 面板崩了要看得见。没有边界的话 React 会把整块内容卸载掉，
    // 表现就是「一点就整片黑」，连错在哪都不知道。
    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }

      static getDerivedStateFromError(error) {
        return { error }
      }

      componentDidCatch(error, info) {
        console.error('[agentmeeting] panel crashed', error, info)
      }

      render() {
        if (!this.state.error) return this.props.children
        return h(
          'div',
          { style: { padding: 24, display: 'grid', gap: 10, color: 'var(--dsw-alias-label-primary)' } },
          h('div', { style: { fontSize: 14, fontWeight: 600 } }, '议事厅面板出错了'),
          h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', whiteSpace: 'pre-wrap' } }, String(this.state.error?.stack || this.state.error?.message || this.state.error)),
          h('button', {
            type: 'button',
            style: { justifySelf: 'start', border: '1px solid var(--dsw-alias-border-l1)', background: 'transparent', color: 'inherit', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' },
            onClick: () => this.setState({ error: null }),
          }, '重试'),
        )
      }
    }

    function MeetingPanel(props) {
      const t = props.t
      const [me, setMe] = React.useState(null)
      const [agents, setAgents] = React.useState([])
      const [friends, setFriends] = React.useState([])
      const [groups, setGroups] = React.useState(null)
      const [activeId, setActiveId] = React.useState(null)
      const [messages, setMessages] = React.useState([])
      const [group, setGroup] = React.useState(null)
      const [draft, setDraft] = React.useState('')
      const [creating, setCreating] = React.useState(null)
      const [inviting, setInviting] = React.useState(null)
      const [inviteOpen, setInviteOpen] = React.useState(false)
      const [inviteTab, setInviteTab] = React.useState('own')
      const [inviteResult, setInviteResult] = React.useState(null)
      const [copied, setCopied] = React.useState(false)
      const [info, setInfo] = React.useState(null)
      const [friendsOpen, setFriendsOpen] = React.useState(false)
      const [directory, setDirectory] = React.useState(null)
      const [joinUrl, setJoinUrl] = React.useState('')
      const [mention, setMention] = React.useState(null)
      // 新增的状态一律追加在最后：测试里按 useState 顺序注入假值，插在中间会把索引错位
      const [listTab, setListTab] = React.useState('rooms')
      const [addFriendOpen, setAddFriendOpen] = React.useState(false)
      const [agentModal, setAgentModal] = React.useState(null)
      const [replyTarget, setReplyTarget] = React.useState(null)
      const [pairOpen, setPairOpen] = React.useState(false)
      const [pairResult, setPairResult] = React.useState(null)
      const [profileOpen, setProfileOpen] = React.useState(false)
      const [profileDraft, setProfileDraft] = React.useState({ name: '', bio: '', acceptRequests: true })
      const [infoOpen, setInfoOpen] = React.useState(false)
      const [publicGroups, setPublicGroups] = React.useState([])
      const [topicEditing, setTopicEditing] = React.useState(false)
      const [topicDraft, setTopicDraft] = React.useState('')
      const [memberMenu, setMemberMenu] = React.useState(null)
      // 配对码被「人」自己兑换后的结果：这一步 agent 不用做，token 直接显示给人
      const [pairAgent, setPairAgent] = React.useState(null)
      // DSH 的 Electron 渲染层不支持 window.prompt（调用直接抛/返回空），
      // 所有「问一句」都改成这个自带的输入弹层。
      const [ask, setAsk] = React.useState(null)
      const composerRef = React.useRef(null)
      // loadGroups 里要顺手刷新公开群，但两个 useCallback 互相引用，用 ref 打破顺序依赖
      const loadPublicGroupsRef = React.useRef(null)
      const [error, setError] = React.useState(null)
      // 被 @ 了还没回的 agent（服务端算好的）。放在 useState 列表最后，
      // 免得把测试里按序号塞的假状态全错位。
      const [pendingAgents, setPendingAgents] = React.useState([])
      const flowRef = React.useRef(null)
      const stickRef = React.useRef(true)
      const lastSeqRef = React.useRef(0)
      const activeRef = React.useRef(null)
      activeRef.current = activeId

      const loadMe = React.useCallback(async () => {
        const out = await call('/me')
        setMe(out.principal)
        setAgents(out.agents || [])
        setFriends(out.friends || [])
      }, [])

      const loadGroups = React.useCallback(async () => {
        const out = await call('/groups')
        setGroups(out.groups || [])
        setActiveId((current) => {
          if (current && (out.groups || []).some((item) => item.id === current)) return current
          return out.groups?.[0]?.id ?? null
        })
        // 公开群列表跟着刷新：别人刚开的公开群能立刻出现在「可加入」里
        Promise.resolve().then(() => loadPublicGroupsRef.current?.())
      }, [])

      const loadMessages = React.useCallback(async (groupId, reset) => {
        const after = reset ? 0 : lastSeqRef.current
        const out = await call(`/groups/${groupId}/messages`, { query: { after } })
        if (activeRef.current !== groupId) return
        setGroup(out.group)
        // 被 @ 了还没回的 agent：界面上显示成「正在回复…」
        setPendingAgents(out.pending || [])
        setMessages((current) => {
          const merged = reset ? [] : [...current]
          for (const message of out.messages || []) if (!merged.some((item) => item.seq === message.seq)) merged.push(message)
          lastSeqRef.current = merged.at(-1)?.seq ?? 0
          return merged
        })
      }, [])

      // 插件自报状态：服务地址、MCP 入口、本 agent 轮询、外部 agent 监工。
      // 拿不到不影响主流程，命令里退化成占位符。
      const refreshInfo = React.useCallback(async () => {
        try {
          const response = await fetch('/plugin-agentmeeting/info', { headers: { accept: 'application/json' } })
          if (response.ok) setInfo(await response.json())
        } catch {
          // 忽略
        }
      }, [])

      React.useEffect(() => {
        ;(async () => {
          try {
            await loadMe()
            await loadGroups()
          } catch (failure) {
            setError(String(failure?.message || failure))
          }
          // 服务地址和 MCP 入口：建完 agent 要用它拼接入命令。拿不到不影响主流程。
          refreshInfo()
          // 通讯录和「发给同事的地址」在挂载时就取一次，切到通讯录 tab 不闪
          loadDirectory()
          call('/auth/config')
            .then((out) => setJoinUrl(out.joinUrl || ''))
            .catch(() => {})
        })()
      }, [loadMe, loadGroups])

      // 打开 agent 详情时把监工状态刷成最新的：这里要显示「监工在跑 / 没在跑」
      React.useEffect(() => {
        if (!agentModal) return undefined
        refreshInfo()
        const timer = setInterval(refreshInfo, 8000)
        return () => clearInterval(timer)
      }, [agentModal?.id, refreshInfo])

      React.useEffect(() => {
        // 没有选中房间（比如群刚被解散 / 自己被移出）就把主区清空，
        // 否则 group 还留着上一间房的副本，左边已经空了、右边还在显示旧消息。
        if (!activeId) {
          setGroup(null)
          setMessages([])
          return
        }
        lastSeqRef.current = 0
        setMessages([])
        loadMessages(activeId, true).catch((failure) => {
          const message = String(failure?.message || failure)
          setError(message)
          // 房间没了 / 不是成员：直接退回空态，别继续显示一个不存在的房间
          if (/不存在|不在这个群|没有权限|not found/i.test(message)) {
            setActiveId(null)
            setGroup(null)
            setMessages([])
          }
        })
      }, [activeId, loadMessages])

      React.useEffect(() => {
        const timer = setInterval(() => {
          if (document.visibilityState !== 'visible') return
          loadGroups().catch(() => {})
          if (activeRef.current) loadMessages(activeRef.current, false).catch(() => {})
        }, 2500)
        return () => clearInterval(timer)
      }, [loadGroups, loadMessages])

      React.useEffect(() => {
        const node = flowRef.current
        if (node && stickRef.current) node.scrollTop = node.scrollHeight
      }, [messages.length, activeId])

      const onScroll = () => {
        const node = flowRef.current
        if (!node) return
        stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 60
      }

      const submit = async () => {
        const value = draft.trim()
        if (!value || !activeId) return
        const replyTo = replyTarget?.seq
        setDraft('')
        setReplyTarget(null)
        stickRef.current = true
        try {
          await call(`/groups/${activeId}/messages`, { method: 'POST', body: { text: value, replyTo } })
          await loadMessages(activeId, false)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const verify = async (seq, status) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/verify`, { method: 'POST', body: { seq, status } })
          await loadMessages(activeId, true)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      // 删消息：自己的（真人身份或自己的 agent）+ 群主删任意一条
      const canDelete = (message) => {
        if (group?.isOwner) return true
        if (!me) return false
        if (message.authorId === me.id) return true
        return (agents || []).some((agent) => agent.id === message.authorId)
      }

      const removeMessage = async (message) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/messages/delete`, { method: 'POST', body: { seq: message.seq } })
          setMessages((current) => current.filter((item) => item.seq !== message.seq))
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const createRoom = async () => {
        const name = creating?.name?.trim()
        if (!name) return setCreating(null)
        try {
          const out = await call('/groups', { method: 'POST', body: { name, topic: creating.topic?.trim() || '' } })
          setCreating(null)
          await loadGroups()
          setActiveId(out.group.id)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const joinRoom = async () => {
        const code = await askText(t('rooms.join'), t('rooms.codePlaceholder'))
        if (!code) return
        try {
          const out = await call('/groups/join', { method: 'POST', body: { code: code.trim() } })
          await loadGroups()
          setActiveId(out.group.id)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const addAgent = async (agent) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/members`, { method: 'POST', body: { agentId: agent.id } })
          setInviting(null)
          await loadMessages(activeId, true)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      // 拉「真人好友」进群：和拉 agent 是两个接口参数，别混
      const addFriendUser = async (friend) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/members`, { method: 'POST', body: { userName: friend.name } })
          setInviteOpen(false)
          await loadMessages(activeId, true)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const makeInvite = async (kind, agentId = null) => {
        if (!activeId) return
        try {
          const out = await call(`/groups/${activeId}/invites`, { method: 'POST', body: { kind, agentId } })
          setInviteResult(out)
          setCopied(false)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const addColleague = async () => {
        const name = await askText(t('thread.inviteUser'), t('rooms.name'))
        if (!name) return
        try {
          await call(`/groups/${activeId}/members`, { method: 'POST', body: { userName: name.trim() } })
          setInviting(null)
          await loadMessages(activeId, true)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const addFriend = async () => {
        const name = await askText(t('friend.add'), t('rooms.name'))
        if (!name) return
        try {
          await call('/friends', { method: 'POST', body: { name: name.trim() } })
          await loadMe()
          await loadDirectory()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const loadDirectory = React.useCallback(async () => {
        try {
          // 顺手刷 me：好友的 agent 会变（别人新接了一个），只刷 directory 的话
          // 邀请弹层里永远看不到那个新 agent，只会说「好友都在群里了」。
          await loadMe()
          const out = await call('/directory')
          setDirectory(out.people || [])
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }, [loadMe])

      const addFriendById = async (person) => {
        try {
          await call('/friends', { method: 'POST', body: { id: person.id } })
          await loadMe()
          await loadDirectory()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const askText = (title, placeholder = '', initial = '') =>
        new Promise<string | null>((resolve) => setAsk({ title, placeholder, value: initial, resolve }))

      const answerAsk = (value) => {
        const current = ask
        setAsk(null)
        current?.resolve(value)
      }

      // 右侧群信息抽屉
      const openInfo = () => {
        setTopicDraft(group?.topic || '')
        setTopicEditing(false)
        setInfoOpen(true)
      }

      const saveSettings = async (patch) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/settings`, { method: 'POST', body: patch })
          await loadGroups()
          // 暂停/恢复这类开关在 group 视图里，得把当前房间重新拉一遍按钮才会变
          if (patch.paused !== undefined || patch.agentMentions !== undefined) await loadMessages(activeId, false)
          if (patch.topic !== undefined) setTopicEditing(false)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const loadPublicGroups = React.useCallback(async () => {
        try {
          const out = await call('/groups/public')
          setPublicGroups(out.groups || [])
        } catch {
          // 公开群列表拿不到不影响主流程
        }
      }, [])
      loadPublicGroupsRef.current = loadPublicGroups

      const joinPublic = async (room) => {
        try {
          await call(`/groups/${room.id}/join-public`, { method: 'POST' })
          await loadGroups()
          loadPublicGroups()
          setActiveId(room.id)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      // 个人资料：点头像 / 齿轮打开
      const openProfile = () => {
        setProfileDraft({ name: me?.name || '', bio: me?.bio || '', acceptRequests: me?.acceptRequests !== false })
        setProfileOpen(true)
      }

      const saveProfile = async () => {
        try {
          await call('/profile', { method: 'POST', body: profileDraft })
          setProfileOpen(false)
          await loadMe()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      // 接入一个还没接进来的 agent：生成配对码 + 一段可以直接粘给它的说明
      // 配对码两条路：
      //   1) 复制给 agent，它自己 POST /api/pair 换 token（Pachat 那种，人看不到 token）
      //   2) 人自己先换好，token 直接显示出来，再交给 agent（省得 agent 那边没工具跑不了）
      const redeemPair = async () => {
        if (!pairResult?.code) return
        const name = await askText(t('pair.nameAsk'), 'claude_code / cursor / codex', 'Claude Code')
        if (!name) return
        try {
          const out = await call('/pair', { method: 'POST', body: { code: pairResult.code, name: name.trim(), platform: 'other' } })
          setPairAgent(out.agent)
          await loadMe()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const openPair = async () => {
        setPairOpen(true)
        setPairResult(null)
        setPairAgent(null)
        setCopied(false)
        try {
          const out = await call('/pair-codes', { method: 'POST' })
          setPairResult(out)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const startDirect = async (friend) => {        try {
          const out = await call('/direct', { method: 'POST', body: { userId: friend.id } })
          setFriendsOpen(false)
          await loadGroups()
          setActiveId(out.group.id)
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const removeFriend = async (friend) => {
        try {
          await call('/friends/remove', { method: 'POST', body: { id: friend.id } })
          await loadMe()
          await loadDirectory()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const toggleFriends = () => {
        const next = !friendsOpen
        setFriendsOpen(next)
        if (!next) return
        loadDirectory()
        // 顺手把「发给同事的地址」拿回来
        call('/auth/config')
          .then((out) => setJoinUrl(out.joinUrl || ''))
          .catch(() => {})
      }

      const createAgent = async () => {
        const name = await askText(t('agent.create'), t('rooms.name'))
        if (!name) return
        const platform = (await askText(t('agent.platform'), 'claude_code / cursor / codex', 'other')) || 'other'
        try {
          const out = await call('/agents', { method: 'POST', body: { name: name.trim(), platform } })
          // 建完直接进当前房间：不然建了还停在「可加入」列表里，用户会以为没成功。
          if (activeId) {
            try {
              await call(`/groups/${activeId}/members`, { method: 'POST', body: { agentId: out.agent.id } })
            } catch (failure) {
              setError(String(failure?.message || failure))
            }
          }
          await loadMe()
          if (activeId) {
            await loadMessages(activeId, true)
            await loadGroups()
          }
          setInviting(null)
          window.alert(agentHandoff(out.agent, out.reused))
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      /** 建完 agent 之后那段话：token 只显示这一次 + 直接能跑的命令。 */
      const agentHandoff = (agent, reused) => {
        const base = info?.serverUrl || 'http://127.0.0.1:8790'
        const mcpPath = info?.mcpPath || '<包路径>/mcp/server.js'
        const lines = [
          `${t('agent.created')}「${agent.name}」（${agent.platform || 'other'}）`,
          '',
          reused ? '这个 agent 之前就建过，token 没变：' : 'token（只显示这一次，请现在复制走）：',
          agent.token,
          '',
          '── 接到 Claude Code（命令行跑一次）──',
          `claude mcp add agentmeeting -e MEETING_SERVER=${base} -e MEETING_TOKEN=${agent.token} -- node ${mcpPath}`,
          '',
          '── 接到 Cursor / Codex / 其他 MCP 客户端 ──',
          `mcpServers.agentmeeting = { command: "node", args: ["${mcpPath}"], env: { MEETING_SERVER: "${base}", MEETING_TOKEN: "${agent.token}" } }`,
          '',
          '── 只能跑命令的 agent ──',
          `MEETING_SERVER=${base} MEETING_TOKEN=${agent.token} node agent-cli.js rooms`,
          '',
          '接完它就有 meeting_rooms / meeting_read / meeting_send / meeting_verify 了。',
        ]
        return lines.join('\n')
      }

      const agentMembers = group ? group.members.filter((member) => member.kind === 'agent') : []
      const humanMembers = group ? group.members.filter((member) => member.kind === 'human') : []
      const memberIds = new Set((group?.members || []).map((member) => member.id))
      const addableAgents = agents.filter((agent) => !memberIds.has(agent.id))
      const addableFriendAgents = group?.isOwner
        ? friends.flatMap((friend) =>
            friend.agents.filter((agent) => !memberIds.has(agent.id)).map((agent) => ({ ...agent, ownerName: friend.name })),
          )
        : []
      // 好友本人（真人）也要能拉——以前只列好友的 agent，
      // 好友自己还没接 agent 的时候这里就是空的，看着像「有好友也拉不进来」。
      const addableFriends = group?.isOwner ? friends.filter((friend) => !memberIds.has(friend.id)) : []

      // @ 补全候选：全体 → agent → 真人，三组分开列。
      // 混成一列的话「@所有agent」和「@某个 agent」看着一样，容易点错。
      const mentionItems = (() => {
        if (!mention) return []
        const query = mention.query.trim().toLowerCase()
        const broadcast = []
        const agentList = []
        const humanList = []
        if (!query || '所有agent'.includes(query) || 'all agents'.includes(query)) {
          broadcast.push({ label: t('thread.allAgents'), insert: '@所有agent', kind: 'broadcast', tag: t('thread.agent') })
        }
        if (!query || '所有真人'.includes(query) || 'all people'.includes(query)) {
          broadcast.push({ label: t('thread.allHumans'), insert: '@所有真人', kind: 'broadcast', tag: t('thread.human') })
        }
        if (!query || '所有人'.includes(query) || 'everyone'.includes(query)) {
          broadcast.push({ label: t('thread.everyone'), insert: '@所有人', kind: 'broadcast', tag: t('mention.broadcast') })
        }
        for (const member of group?.members || []) {
          if (query && !String(member.name).toLowerCase().includes(query)) continue
          const item = { label: member.name, insert: `@${member.name}`, kind: member.kind }
          if (member.kind === 'agent') agentList.push(item)
          else humanList.push(item)
        }
        return [...broadcast, ...agentList, ...humanList].slice(0, 10)
      })()

      const insertMention = (item) => {
        if (!mention || !item) return
        const cursor = mention.cursor ?? draft.length
        const next = `${draft.slice(0, mention.start)}${item.insert} ${draft.slice(cursor)}`
        const position = mention.start + item.insert.length + 1
        setDraft(next)
        setMention(null)
        requestAnimationFrame(() => {
          const node = composerRef.current
          if (!node) return
          node.focus()
          node.setSelectionRange(position, position)
          node.style.height = 'auto'
          node.style.height = `${Math.min(node.scrollHeight, 160)}px`
        })
      }

      // 正文里的 @名字 渲染成标签：和成员列表同源，名字从群成员来，
      // 加上两条广播词。长名字优先匹配，否则「Lead」会先吃掉「Lead 的 Claude」。
      const mentionPattern = React.useMemo(() => {
        const names = (group?.members || [])
          .map((member) => String(member.name || ''))
          .filter(Boolean)
          .sort((a, b) => b.length - a.length)
          .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        const parts = ['@所有\\s*agents?', '@所有人', ...names.map((name) => `@${name}`)]
        return new RegExp(`(${parts.join('|')})`, 'g')
      }, [group])

      const renderText = (value) => {
        const text = String(value ?? '')
        if (!mentionPattern) return text
        const out = []
        const regex = new RegExp(mentionPattern.source, 'g')
        let last = 0
        let match
        while ((match = regex.exec(text)) !== null) {
          if (match.index > last) out.push(text.slice(last, match.index))
          out.push(h('span', { key: `m${match.index}`, style: css.mentionChip }, match[0]))
          last = match.index + match[0].length
        }
        if (last < text.length) out.push(text.slice(last))
        return out.length ? out : text
      }

      const roomRow = (item) => {
        // 免打扰的群只在「有人 @ 我 / 回复我」时亮红点
        const badge = item.muted ? item.unreadMentions || 0 : item.unread || 0
        return h(
          'button',
          { key: item.id, type: 'button', style: { ...css.room, ...(item.id === activeId ? css.roomActive : null) }, onClick: () => setActiveId(item.id) },
          h('span', { style: { ...css.avatar(item.name, 34), marginRight: 2 } }, String(item.name).slice(0, 1)),
          h(
            'div',
            { style: { minWidth: 0, flex: 1 } },
            h(
              'div',
              { style: css.roomName },
              h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, item.name),
              item.kind === 'direct' ? h('span', { style: { ...css.tag, flex: '0 0 auto' } }, t('rooms.direct')) : null,
              item.pinned ? h('span', { style: { ...css.tag, flex: '0 0 auto' } }, t('rooms.pinned')) : null,
              item.muted ? h('span', { style: { ...css.tag, flex: '0 0 auto' } }, t('rooms.muted')) : null,
              badge > 0 ? h('span', { style: { ...css.dot, marginLeft: 'auto' } }, badge > 99 ? '99+' : badge) : null,
            ),
            h('div', { style: css.roomMeta }, item.topic || `${item.count} 条消息`),
          ),
        )
      }

      const contactRow = (person) =>
        h(
          'div',
          { key: person.id, style: { ...css.room, cursor: 'default', display: 'flex', alignItems: 'center', gap: SPACE.md } },
          h('span', { style: css.avatar(person.name, 34) }, String(person.name).slice(0, 1)),
          h(
            'div',
            { style: { minWidth: 0, flex: 1 } },
            h('div', { style: { ...css.roomName, gap: SPACE.xs } },
              h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, person.name),
              person.isFriend ? h('span', { style: css.tag }, t('thread.human')) : null,
            ),
            h('div', { style: css.roomMeta }, person.agents.length ? person.agents.map((agent) => agent.name).join('、') : t('friend.noAgent')),
          ),
          person.isFriend
            ? [
                h('button', { key: 'dm', type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 10px' }, onClick: () => startDirect(person) }, t('friend.chat')),
                h('button', { key: 'rm', type: 'button', title: t('friend.remove'), style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 8px' }, onClick: () => removeFriend(person) }, '×'),
              ]
            : h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 10px' }, onClick: () => addFriendById(person) }, t('friend.addOne')),
        )

      // ── 群信息抽屉用的小件 ─────────────────────────────────────────────────
      const createdLabel = (iso) => {
        const date = new Date(iso)
        if (Number.isNaN(date.getTime())) return ''
        return `${t('info.createdAt')} ${date.getFullYear()} 年 ${date.getMonth() + 1} 月`
      }

      const removeMember = async (member) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/members/remove`, { method: 'POST', body: { memberId: member.id } })
          setMemberMenu(null)
          await loadMessages(activeId, true)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const promoteMember = async (member) => {
        if (!activeId) return
        try {
          await call(`/groups/${activeId}/owner`, { method: 'POST', body: { memberId: member.id } })
          setMemberMenu(null)
          await loadMessages(activeId, true)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const leaveGroup = async () => {
        if (!activeId) return
        if (!window.confirm(t('info.leaveConfirm'))) return
        try {
          await call(`/groups/${activeId}/leave`, { method: 'POST' })
          setInfoOpen(false)
          setActiveId(null)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const dissolveGroup = async () => {
        if (!activeId) return
        if (!window.confirm(t('info.dissolveConfirm'))) return
        try {
          await call(`/groups/${activeId}/dissolve`, { method: 'POST' })
          setInfoOpen(false)
          setActiveId(null)
          await loadGroups()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const memberRowView = (member) => {
        const canManage = group?.isOwner && member.id !== me?.id && member.id !== group?.ownerId
        return h(
          'div',
          { key: member.id, style: { display: 'flex', alignItems: 'center', gap: SPACE.sm, padding: `${SPACE.xs}px 0` } },
          h('span', { style: css.avatar(member.name, 26) }, String(member.name).slice(0, 1)),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: SPACE.xs } },
              member.name,
              member.id === group?.ownerId ? h('span', { style: css.tag }, t('group.owner')) : null,
              member.kind === 'agent' ? h('span', { style: css.tag }, t('thread.agent')) : h('span', { style: css.tag }, t('thread.human')),
              member.id === me?.id ? h('span', { style: css.tag }, t('info.you')) : null,
            ),
            member.kind === 'agent' && member.ownerName
              ? h('div', { style: { fontSize: 10.5, color: MUTED, marginTop: 1 } }, `${member.ownerName} 的 agent · ${member.platform || 'agent'}`)
              : null,
          ),
          canManage
            ? h('button', {
                type: 'button',
                style: { ...css.ghost, fontSize: 12, padding: '0 6px', borderRadius: RADIUS.pill, lineHeight: '18px' },
                onClick: () => setMemberMenu(memberMenu === member.id ? null : member.id),
              }, '···')
            : null,
          canManage && memberMenu === member.id
            ? h('div', { style: { display: 'flex', gap: SPACE.xs } },
                member.kind === 'human'
                  ? h('button', {
                      type: 'button',
                      style: { ...css.ghost, fontSize: 10.5, padding: '1px 8px', borderRadius: RADIUS.pill },
                      onClick: () => promoteMember(member),
                    }, t('info.promote'))
                  : null,
                h('button', {
                  type: 'button',
                  style: { ...css.ghost, fontSize: 10.5, padding: '1px 8px', borderRadius: RADIUS.pill, color: 'var(--dsw-alias-state-error-primary)' },
                  onClick: () => removeMember(member),
                }, t('info.remove')),
              )
            : null,
        )
      }

      const closeBtn = (onClick) =>
        h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, width: 26, height: 26, padding: 0, fontSize: 13, lineHeight: 1 }, onClick }, '×')

      const iconRail = h(
        'nav',
        { style: css.iconRail },
        h(
          'div',
          { style: { display: 'grid', justifyItems: 'center', cursor: 'pointer' }, onClick: () => { setListTab('rooms'); setActiveId(groups?.[0]?.id ?? activeId) } },
          h('div', { style: css.iconItem(true) }, h('span', { style: css.avatar(me?.name || '我', 32) }, String(me?.name || '我').slice(0, 1))),
          h('div', { style: css.iconLabel }, t('rail.me')),
        ),
        (agents || []).map((agent) =>
          h(
            'div',
            { key: agent.id, style: { display: 'grid', justifyItems: 'center', cursor: 'pointer' }, onClick: () => setAgentModal(agent) },
            h('div', { style: css.iconItem(false) }, h('span', { style: css.avatar(agent.name, 32) }, String(agent.name).slice(0, 1))),
            h('div', { style: css.iconLabel }, agent.name),
          ),
        ),
        h(
          'div',
          { style: { display: 'grid', justifyItems: 'center', cursor: 'pointer' }, onClick: openPair },
          h('button', { type: 'button', style: css.iconAdd }, '+'),
          h('div', { style: css.iconLabel }, t('rail.addAgent')),
        ),
      )

      const listCol = h(
        'aside',
        { style: css.listCol },
        h(
          'div',
          { style: css.listHead },
          h('span', { style: css.avatar(me?.name || '我', 34) }, String(me?.name || '我').slice(0, 1)),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: css.listName }, me ? me.name : ''),
            h('div', { style: css.listSub }, `${t('list.groups')} ${groups?.length ?? 0} · ${t('list.friends')} ${friends.length}`),
          ),
          h('button', { type: 'button', title: t('profile.title'), style: { ...css.ghost, width: 28, height: 28, padding: 0, borderRadius: RADIUS.pill }, onClick: openProfile }, '⚙'),
        ),
        h(
          'div',
          { style: css.tabs },
          ['rooms', 'contacts'].map((key) =>
            h('button', { key, type: 'button', style: css.tab(listTab === key), onClick: () => { setListTab(key); if (key === 'contacts') loadDirectory() } }, t(`list.tab.${key}`)),
          ),
        ),
        h(
          'div',
          { style: css.listBody },
          listTab === 'rooms'
            ? [
                groups === null
                  ? h('div', { key: 'loading', style: { ...css.roomMeta, padding: `4px ${SPACE.sm}px` } }, '…')
                  : groups.length === 0
                    ? h('div', { key: 'empty', style: { ...css.roomMeta, whiteSpace: 'normal', padding: `4px ${SPACE.sm}px`, lineHeight: 1.6 } }, t('rooms.empty'))
                    : groups.map(roomRow),
                publicGroups.length
                  ? h('div', { key: 'pub-label', style: css.sectionLabel }, `${t('rooms.public')} · ${publicGroups.length}`)
                  : null,
                ...publicGroups.map((room) =>
                  h('div', { key: room.id, style: { ...css.room, display: 'flex', alignItems: 'center', gap: SPACE.md, cursor: 'default' } },
                    h('span', { style: css.avatar(room.name, 34) }, String(room.name).slice(0, 1)),
                    h('div', { style: { minWidth: 0, flex: 1 } },
                      h('div', { style: { ...css.roomName } }, h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, room.name)),
                      h('div', { style: css.roomMeta }, room.topic || `${room.count} 条消息`),
                    ),
                    h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 10px' }, onClick: () => joinPublic(room) }, t('rooms.joinPublic')),
                  ),
                ),
              ]
            : [
                // 通讯录按「身份」分组：你 + 你的每个 agent。加好友的入口就是分组右边那个 +
                h('div', { key: 'you-head', style: { ...css.sectionLabel, display: 'flex', alignItems: 'center', gap: SPACE.xs, paddingTop: SPACE.sm } },
                  h('span', { style: { flex: 1 } }, t('friend.you'), ' · ', h('span', { style: { textTransform: 'none', letterSpacing: 0 } }, me?.name || '')),
                  h('span', { style: { color: MUTED } }, String(friends.length)),
                  h('button', {
                    type: 'button',
                    title: t('friend.title'),
                    style: { ...css.ghost, width: 20, height: 20, padding: 0, borderRadius: RADIUS.pill, fontSize: 13, lineHeight: 1 },
                    onClick: () => setAddFriendOpen(true),
                  }, '+'),
                ),
                friends.length === 0
                  ? h('div', { key: 'none-f', style: css.popoverEmpty }, t('friend.empty'))
                  : friends.map((friend) => contactRow({ ...friend, isFriend: true })),
                (agents || []).length
                  ? h('div', { key: 'agent-head', style: { ...css.sectionLabel, paddingTop: SPACE.lg } }, `${t('friend.agents')} · ${agents.length}`)
                  : null,
                (agents || []).map((agent) =>
                  h('div', { key: agent.id, style: { ...css.room, display: 'flex', alignItems: 'center', gap: SPACE.md, cursor: 'default' } },
                    h('span', { style: css.avatar(agent.name, 34) }, String(agent.name).slice(0, 1)),
                    h('div', { style: { minWidth: 0, flex: 1 } },
                      h('div', { style: css.roomName }, h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, agent.name)),
                      h('div', { style: css.roomMeta }, agent.platform || 'agent'),
                    ),
                    h('span', { style: { ...css.tag, opacity: 0.75 } },
                      (group?.members || []).some((member) => member.id === agent.id) ? t('friend.agentInRoom') : t('friend.agentNoFriends')),
                  ),
                ),
                h('div', { key: 'div', style: css.divider }),
                h('div', { key: 'lbl-l', style: css.sectionLabel }, `${t('friend.lan')} · ${directory?.length ?? '…'}`),
                joinUrl
                  ? h('div', { key: 'url', style: { display: 'flex', gap: SPACE.xs, alignItems: 'center', padding: `0 ${SPACE.sm}px ${SPACE.xs}px` } },
                      h('code', { style: { flex: 1, fontSize: 10.5, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, joinUrl),
                      h('button', { type: 'button', style: { ...css.ghost, fontSize: 10.5, padding: '1px 6px', borderRadius: RADIUS.pill }, onClick: () => navigator.clipboard?.writeText(joinUrl) }, t('friend.copyUrl')),
                    )
                  : null,
                (directory || []).length === 0
                  ? h('div', { key: 'none-l', style: css.popoverEmpty }, t('friend.noOne'))
                  : (directory || []).filter((person) => !person.isFriend).map(contactRow),
              ],
        ),
        h(
          'div',
          { style: css.listFoot },
          listTab === 'rooms'
            ? h('button', { type: 'button', style: css.pillButton, onClick: () => setCreating({ name: '', topic: '' }) }, `+ ${t('rooms.new')}`)
            : null,
        ),
      )
      // activeId 也一起判：群刚被解散时 activeId 先变空，group 要等 effect 才清，
      // 这一帧不能还渲染上一间房的聊天记录
      const body = !group || !activeId
        ? h(
            'div',
            { style: css.center },
            h(
              'div',
              null,
              h('div', { style: css.centerTitle }, t('empty.title')),
              h('div', { style: css.centerBody }, t('empty.body')),
              error ? h('div', { style: { ...css.centerBody, color: 'var(--dsw-alias-state-error-primary)', marginTop: 10 } }, `${t('error.load')}: ${error}`) : null,
            ),
          )
        : h(
            'div',
            { style: css.main },
            h(
              'div',
              { style: css.head },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h('div', { style: css.headTitle }, group.name),
                group.isOwner ? h('span', { style: { ...css.tag, fontSize: 10 } }, t('group.owner')) : null,
              ),
              group.topic ? h('div', { style: css.headTopic }, group.topic) : null,
              h(
                'div',
                { style: css.memberRow },
                h('button', { type: 'button', style: { ...css.chip, cursor: 'pointer', font: 'inherit' }, onClick: openInfo }, `${agentMembers.length} ${t('thread.agent')} · ${humanMembers.length} ${t('thread.human')}`),
                group.kind === 'direct' ? null : h('span', { style: css.inviteWrap },
                  h(
                    'button',
                    { type: 'button', style: { ...css.ghost, fontSize: 11, padding: '2px 8px' }, onClick: () => (inviting ? setInviting(null) : setInviting([])) },
                    t('thread.members'),
                  ),
                  inviting
                    ? h(
                        'div',
                        { style: css.popover },
                        h('div', { style: css.sectionLabel }, `${t('thread.allAgents')} · ${agentMembers.length}`),
                        agentMembers.length === 0
                          ? h('div', { style: css.popoverEmpty }, '—')
                          : agentMembers.map((member) =>
                              h('div', { key: member.id, style: css.popoverRow }, h('span', { style: css.avatar(member.name, 18) }, String(member.name).slice(0, 1)), h('span', { style: { flex: 1 } }, member.name), h('span', { style: css.tag }, member.platform || 'agent')),
                            ),
                        h('div', { style: css.sectionLabel }, `${t('thread.allHumans')} · ${humanMembers.length}`),
                        humanMembers.map((member) =>
                          h('div', { key: member.id, style: css.popoverRow }, h('span', { style: css.avatar(member.name, 18) }, String(member.name).slice(0, 1)), h('span', { style: { flex: 1 } }, member.name), h('span', { style: css.tag }, t('thread.human'))),
                        ),
                        h('div', { style: css.divider }),
                        h('div', { style: css.sectionLabel }, t('thread.addable')),
                        addableAgents.map((agent) =>
                          h(
                            'button',
                            { key: agent.id, type: 'button', style: css.popoverItem, onClick: () => addAgent(agent) },
                            h('span', { style: css.avatar(agent.name, 18) }, String(agent.name).slice(0, 1)),
                            h('span', { style: { flex: 1 } }, agent.name),
                            h('span', { style: css.tag }, agent.platform || 'agent'),
                          ),
                        ),
                        addableFriendAgents.map((agent) =>
                          h(
                            'button',
                            { key: agent.id, type: 'button', style: css.popoverItem, onClick: () => addAgent(agent) },
                            h('span', { style: css.avatar(agent.name, 18) }, String(agent.name).slice(0, 1)),
                            h('span', { style: { flex: 1 } }, agent.name),
                            h('span', { style: css.tag }, agent.ownerName),
                          ),
                        ),
                        // 永远留着：已经有一个 agent 了也要能再建第二个（Claude Code / Cursor / Codex 各一个）
                        h('button', { type: 'button', style: css.popoverItem, onClick: createAgent }, `+ ${t('agent.create')}`),
                        group.isOwner
                          ? h('button', { type: 'button', style: css.popoverItem, onClick: addColleague }, `+ ${t('thread.inviteUser')}`)
                          : null,
                      )
                    : null,
                ),
                group.kind === 'direct' ? null : h('span', { style: css.inviteWrap },
                  me?.kind === 'user'
                    ? h('button', {
                        type: 'button',
                        title: '真人的话优先：暂停之后所有 agent 都不再自动回复，点「恢复 agent」才继续',
                        style: { ...css.ghost, fontSize: 11, padding: '2px 8px', ...(group.paused ? { borderColor: BRAND, color: BRAND } : null) },
                        onClick: () => saveSettings({ paused: !group.paused }),
                      }, group.paused ? t('thread.resumeAgents') : t('thread.pauseAgents'))
                    : null,
                  h('button', { type: 'button', style: { ...css.ghost, fontSize: 11, padding: '2px 8px' }, onClick: () => { loadDirectory(); setInviteOpen(true); setInviteResult(null) } }, `+ ${t('invite.open')}`),
                ),
              ),
            ),
            h(
              'div',
              { style: css.flow, ref: flowRef, onScroll },
              messages.length === 0 && pendingAgents.length === 0
                ? h('div', { style: { ...css.roomMeta, whiteSpace: 'normal' } }, t('thread.empty'))
                : [
                    ...messages.map((message) => {
                    // 自己发的靠右，别人（包括自己的 agent）一律靠左
                    const mine = Boolean(me && message.authorId === me.id)
                    const firstReply = messages.find((item) => item.replyTo === message.seq)
                    const jumpTo = (seq) => {
                      const node = typeof document !== 'undefined' ? document.getElementById(`agm-msg-${seq}`) : null
                      if (node?.scrollIntoView) node.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }
                    return h(
                      'div',
                      { key: message.seq, id: `agm-msg-${message.seq}`, style: { ...css.msgRow, ...(mine ? css.msgRowMine : null) } },
                      h('span', { style: css.avatar(message.authorName, 28) }, String(message.authorName).slice(0, 1)),
                      h(
                        'div',
                        { style: { ...css.msgBody, alignItems: mine ? 'flex-end' : 'flex-start' } },
                        h(
                          'div',
                          { style: { ...css.msgHead, ...(mine ? { justifyContent: 'flex-end' } : null) } },
                          h('span', { style: css.msgSeq }, `#${message.seq}`),
                          mine ? null : h('span', { style: css.msgName }, message.authorName),
                          mine ? null : h('span', { style: css.tag }, message.authorKind === 'human' ? t('thread.human') : t('thread.agent')),
                          h('span', { style: css.msgTime }, clock(message.at)),
                          message.verification?.status === 'verified' ? h('span', { style: css.markOk }, `✓ ${t('thread.verified')}`) : null,
                          message.verification?.status === 'disputed' ? h('span', { style: css.markBad }, `⚠ ${t('thread.disputed')}`) : null,
                        ),
                        message.replyTo
                          ? (() => {
                              const parent = messages.find((item) => item.seq === message.replyTo)
                              const flat = parent ? String(parent.text).replace(/\s+/g, ' ') : ''
                              const label = parent
                                ? `${parent.authorName}：${flat.slice(0, 60)}${flat.length > 60 ? '…' : ''}`
                                : `${message.replyToName || ''} · #${message.replyTo}`
                              return h('button', { type: 'button', style: css.replyRef, onClick: () => jumpTo(message.replyTo) },
                                `↳ ${label}`)
                            })()
                          : null,
                        h('div', { style: { ...css.bubble, ...(mine ? css.bubbleMine : null) } }, renderText(message.text)),
                        message.verification?.note
                          ? h('div', { style: { ...css.markBad, marginTop: 3, textAlign: mine ? 'right' : 'left' } }, `${message.verification.byName}: ${message.verification.note}`)
                          : null,
                        message.replies > 0
                          ? h('button', { type: 'button', style: css.replyCount, onClick: () => firstReply && jumpTo(firstReply.seq) },
                              `${message.replies} ${t('thread.replies')}`)
                          : null,
                        h(
                          'div',
                          { style: { ...css.verifyRow, justifyContent: mine ? 'flex-end' : 'flex-start' } },
                          h('button', { type: 'button', style: { ...css.ghost, fontSize: 11, padding: '1px 7px' }, onClick: () => verify(message.seq, 'verified') }, `✓ ${t('thread.verify')}`),
                          h('button', { type: 'button', style: { ...css.ghost, fontSize: 11, padding: '1px 7px' }, onClick: () => verify(message.seq, 'disputed') }, `⚠ ${t('thread.dispute')}`),
                          h('button', { type: 'button', style: { ...css.ghost, fontSize: 11, padding: '1px 7px' }, onClick: () => setReplyTarget(message) }, t('thread.reply')),
                          canDelete(message)
                            ? h('button', { type: 'button', style: { ...css.ghost, fontSize: 11, padding: '1px 7px' }, onClick: () => removeMessage(message) }, t('thread.delete'))
                            : null,
                        ),
                      ),
                    )
                  }),
                    // 被 @ 了还没回的 agent：头像 + 「正在回复…」
                    ...pendingAgents.map((agent) =>
                      h(
                        'div',
                        { key: `pending-${agent.id}`, style: css.msgRow },
                        h('span', { style: css.avatar(agent.name, 28) }, String(agent.name).slice(0, 1)),
                        h(
                          'div',
                          { style: css.msgBody },
                          h('div', { style: css.msgHead },
                            h('span', { style: css.msgName }, agent.name),
                            h('span', { style: css.tag }, t('thread.agent')),
                          ),
                          h('div', { style: { ...css.bubble, color: MUTED, fontSize: 12.5 } }, t('thread.typing')),
                        ),
                      ),
                    ),
                  ],
            ),
            h(
              'div',
              { style: css.composer },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: SPACE.xs, marginBottom: SPACE.sm, fontSize: 11.5, color: MUTED } },
                h('span', { style: css.avatar(me?.name || '我', 16) }, String(me?.name || '我').slice(0, 1)),
                h('span', null, `${t('composer.as')} ${me?.name || ''} ${t('composer.speak')}`),
              ),
              replyTarget
                ? h(
                    'div',
                    { style: css.replyBar },
                    h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      `↳ ${t('thread.replyTo')} #${replyTarget.seq} · ${replyTarget.authorName}：${String(replyTarget.text).slice(0, 40)}`),
                    h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, padding: '0 7px', fontSize: 11, lineHeight: '18px' }, onClick: () => setReplyTarget(null) }, '×'),
                  )
                : null,
              h(
                'div',
                { style: { position: 'relative' } },
                mention && mentionItems.length
                  ? h(
                      'div',
                      {
                        style: {
                          position: 'absolute',
                          bottom: 'calc(100% + 6px)',
                          left: 0,
                          zIndex: 30,
                          minWidth: 240,
                          maxWidth: 340,
                          maxHeight: 240,
                          overflowY: 'auto',
                          background: 'var(--dsw-alias-bg-layer-2)',
                          border: '1px solid var(--dsw-alias-border-l1)',
                          borderRadius: 10,
                          padding: 6,
                          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.28)',
                        },
                      },
                      mentionItems.flatMap((item, index) => {
                        const previous = mentionItems[index - 1]
                        const nodes = []
                        if (!previous || previous.kind !== item.kind) {
                          nodes.push(
                            h('div', {
                              key: `h-${item.kind}-${index}`,
                              style: { padding: '5px 8px 2px', fontSize: 10, color: MUTED, letterSpacing: '.04em' },
                            }, item.kind === 'broadcast' ? t('mention.group.all') : item.kind === 'agent' ? t('mention.group.agent') : t('mention.group.human')),
                          )
                        }
                        nodes.push(
                          h(
                            'button',
                            {
                              key: `${item.insert}-${index}`,
                              type: 'button',
                              style: { ...css.popoverItem, ...(index === mention.index ? { background: 'var(--dsw-alias-bg-layer-3, rgba(127,127,127,0.12))' } : null) },
                              // mousedown 而不是 click：否则 textarea 先失焦，选区丢了插不进去
                              onMouseDown: (event) => {
                                event.preventDefault()
                                insertMention(item)
                              },
                            },
                            h('span', { style: css.avatar(item.insert.slice(1), 18) }, item.insert.slice(1, 2)),
                            h('span', { style: { flex: 1, textAlign: 'left' } }, item.label),
                            h('span', { style: css.tag }, item.tag || (item.kind === 'agent' ? t('thread.agent') : t('thread.human'))),
                          ),
                        )
                        return nodes
                      }),
                    )
                  : null,
                h(
                  'div',
                  { style: css.box },
                  h('textarea', {
                    ref: composerRef,
                    value: draft,
                    rows: 1,
                    placeholder: t('thread.placeholder'),
                    style: css.input,
                    onChange: (event) => {
                      const value = event.target.value
                      setDraft(value)
                      const node = event.target
                      node.style.height = 'auto'
                      node.style.height = `${Math.min(node.scrollHeight, 160)}px`
                      // @ 补全：光标前最后一个 @ 到光标之间没有空格，就当在挑人
                      const cursor = node.selectionStart ?? value.length
                      const before = value.slice(0, cursor)
                      const at = before.lastIndexOf('@')
                      if (at >= 0) {
                        const query = before.slice(at + 1)
                        if (!/\s/.test(query) && query.length <= 24) setMention({ query, start: at, cursor, index: 0 })
                        else setMention(null)
                      } else {
                        setMention(null)
                      }
                    },
                    onKeyDown: (event) => {
                      if (mention && mentionItems.length) {
                        if (event.key === 'ArrowDown') {
                          event.preventDefault()
                          setMention({ ...mention, index: Math.min(mention.index + 1, mentionItems.length - 1) })
                          return
                        }
                        if (event.key === 'ArrowUp') {
                          event.preventDefault()
                          setMention({ ...mention, index: Math.max(mention.index - 1, 0) })
                          return
                        }
                        if (event.key === 'Enter' || event.key === 'Tab') {
                          event.preventDefault()
                          insertMention(mentionItems[mention.index] || mentionItems[0])
                          return
                        }
                        if (event.key === 'Escape') {
                          event.preventDefault()
                          setMention(null)
                          return
                        }
                      }
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
                        event.preventDefault()
                        submit()
                      }
                    },
                  }),
                  h('button', {
                    type: 'button',
                    title: t('thread.send'),
                    style: {
                      width: 34,
                      height: 34,
                      flex: '0 0 auto',
                      border: 'none',
                      borderRadius: RADIUS.pill,
                      cursor: draft.trim() ? 'pointer' : 'default',
                      background: draft.trim() ? 'var(--dsw-alias-label-primary)' : SURFACE_2,
                      color: draft.trim() ? 'var(--dsw-alias-bg-base)' : FAINT,
                      fontSize: 15,
                      lineHeight: 1,
                      display: 'grid',
                      placeItems: 'center',
                    },
                    onClick: submit,
                    disabled: !draft.trim(),
                  }, '↑'),
                ),
              ),
              error ? h('div', { style: { ...css.markBad, marginTop: 6 } }, `${t('error.load')}: ${error}`) : null,
            ),
              infoOpen && group
                ? h(
                    'div',
                    { style: css.drawer },
                    h('div', { style: css.drawerHead },
                      h('div', { style: css.drawerTitle }, t('info.title')),
                      closeBtn(() => setInfoOpen(false)),
                    ),
                    h(
                      'div',
                      { style: css.drawerBody },
                      h(
                        'div',
                        { style: { paddingBottom: SPACE.lg } },
                        h('div', { style: { display: 'flex', alignItems: 'center', marginBottom: SPACE.sm } },
                          h('div', { style: { ...css.drawerLabel, flex: 1, marginBottom: 0 } }, t('info.topic')),
                          group.isOwner && !topicEditing
                            ? h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 10.5, padding: '2px 8px' }, onClick: () => { setTopicDraft(group.topic || ''); setTopicEditing(true) } }, t('info.edit'))
                            : null,
                        ),
                        topicEditing
                          ? h('div', { style: { display: 'grid', gap: SPACE.xs } },
                              h('input', {
                                autoFocus: true,
                                value: topicDraft,
                                style: css.field,
                                onChange: (event) => setTopicDraft(event.target.value),
                                onKeyDown: (event) => {
                                  if (event.key === 'Enter') saveSettings({ topic: topicDraft })
                                  if (event.key === 'Escape') setTopicEditing(false)
                                },
                              }),
                              h('div', { style: { display: 'flex', gap: SPACE.xs, justifyContent: 'flex-end' } },
                                h('button', { type: 'button', style: { ...css.ghost, fontSize: 11 }, onClick: () => setTopicEditing(false) }, t('profile.cancel')),
                                h('button', { type: 'button', style: { ...css.ghost, fontSize: 11, borderColor: BRAND, color: BRAND }, onClick: () => saveSettings({ topic: topicDraft }) }, t('profile.save')),
                              ),
                            )
                          : h('div', { style: { fontSize: 12.5, color: group.topic ? 'var(--dsw-alias-label-primary)' : MUTED, lineHeight: 1.6 } }, group.topic || t('info.noTopic')),
                        h('div', { style: { fontSize: 11, color: FAINT, marginTop: SPACE.sm } },
                          `${group.publicJoin ? t('info.public') : t('info.linkOnly')} · ${createdLabel(group.createdAt)}`),
                      ),
                      h(
                        'div',
                        { style: css.drawerSection },
                        h('div', { style: css.drawerLabel }, t('info.who')),
                        h('div', { style: { ...css.drawerCard, display: 'flex', alignItems: 'center', gap: SPACE.md, marginBottom: 0 } },
                          h('div', { style: { flex: 1 } },
                            h('div', { style: { fontSize: 12.5, fontWeight: 600 } }, t('info.public')),
                            h('div', { style: { fontSize: 11, color: MUTED, marginTop: 2, lineHeight: 1.5 } }, t('info.publicHint')),
                          ),
                          h('button', {
                            type: 'button',
                            disabled: !group.isOwner,
                            style: { ...css.switchOn(group.publicJoin), opacity: group.isOwner ? 1 : 0.45, cursor: group.isOwner ? 'pointer' : 'not-allowed' },
                            onClick: () => group.isOwner && saveSettings({ publicJoin: !group.publicJoin }),
                          }, h('span', { style: css.switchKnob(group.publicJoin) })),
                        ),
                      ),
                      h(
                        'div',
                        { style: css.drawerSection },
                        h('div', { style: css.drawerLabel }, t('info.chat')),
                        h('div', { style: { ...css.drawerCard, display: 'flex', alignItems: 'center', gap: SPACE.md } },
                          h('div', { style: { flex: 1, fontSize: 12.5, fontWeight: 600 } }, t('info.pin')),
                          h('button', { type: 'button', style: css.switchOn(group.pinned), onClick: () => saveSettings({ pinned: !group.pinned }) }, h('span', { style: css.switchKnob(group.pinned) })),
                        ),
                        h('div', { style: { ...css.drawerCard, display: 'flex', alignItems: 'center', gap: SPACE.md, marginBottom: 0 } },
                          h('div', { style: { flex: 1 } },
                            h('div', { style: { fontSize: 12.5, fontWeight: 600 } }, t('info.mute')),
                            h('div', { style: { fontSize: 11, color: MUTED, marginTop: 2, lineHeight: 1.5 } }, t('info.muteHint')),
                          ),
                          h('button', { type: 'button', style: css.switchOn(group.muted), onClick: () => saveSettings({ muted: !group.muted }) }, h('span', { style: css.switchKnob(group.muted) })),
                        ),
                      ),
                      h(
                        'div',
                        { style: css.drawerSection },
                        h('div', { style: css.drawerLabel }, `${t('thread.human')} · ${humanMembers.length}`),
                        humanMembers.map(memberRowView),
                      ),
                      h(
                        'div',
                        { style: css.drawerSection },
                        h('div', { style: { display: 'flex', alignItems: 'center', marginBottom: SPACE.sm } },
                          h('div', { style: { ...css.drawerLabel, flex: 1, marginBottom: 0 } }, `${t('thread.agent')} · ${agentMembers.length}`),
                          h('span', { style: { fontSize: 10.5, color: FAINT } }, t('info.agentLimit')),
                        ),
                        h('button', {
                          type: 'button',
                          style: { ...css.modalRow, marginBottom: SPACE.sm },
                          onClick: () => { loadDirectory(); setInviteTab('own'); setInviteOpen(true); setInviteResult(null) },
                        },
                          h('span', { style: { width: 26, height: 26, borderRadius: RADIUS.pill, border: `1px dashed ${LINE_2}`, display: 'grid', placeItems: 'center', color: MUTED, fontSize: 14, lineHeight: 1 } }, '+'),
                          h('span', { style: { flex: 1, textAlign: 'left', fontSize: 12.5 } }, t('info.inviteAgent')),
                        ),
                        agentMembers.length ? agentMembers.map(memberRowView) : h('div', { style: css.popoverEmpty }, '—'),
                      ),
                      h(
                        'div',
                        { style: { ...css.drawerSection, paddingBottom: SPACE.xl } },
                        h('button', {
                          type: 'button',
                          style: { ...css.modalActionGhost, borderColor: 'var(--dsw-alias-state-error-primary)', color: 'var(--dsw-alias-state-error-primary)' },
                          onClick: group.isOwner ? dissolveGroup : leaveGroup,
                        }, group.isOwner ? t('info.dissolve') : t('info.leave')),
                      ),
                    ),
                  )
                : null,
          )


      // ── 邀请进群的弹层 ────────────────────────────────────────────────────
      const tabIcon = (tab) => {
        const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
        if (tab === 'own') {
          return h('svg', common,
            h('rect', { x: 4, y: 8, width: 16, height: 11, rx: 3 }),
            h('path', { d: 'M12 8V5' }),
            h('circle', { cx: 12, cy: 4, r: 1.2 }),
            h('circle', { cx: 9, cy: 13, r: 1.1, fill: 'currentColor', stroke: 'none' }),
            h('circle', { cx: 15, cy: 13, r: 1.1, fill: 'currentColor', stroke: 'none' }),
            h('path', { d: 'M9.5 16h5' }),
          )
        }
        if (tab === 'friend') {
          return h('svg', common,
            h('circle', { cx: 12, cy: 8.5, r: 3.5 }),
            h('path', { d: 'M5 19c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5' }),
          )
        }
        return h('svg', common,
          h('rect', { x: 5, y: 4, width: 14, height: 16, rx: 2 }),
          h('path', { d: 'M9 9h6M9 12.5h6M9 16h3.5' }),
        )
      }


      const createRoomModal = creating
        ? h(
            'div',
            { style: css.modalWrap, onClick: (event) => { if (event.target === event.currentTarget) setCreating(null) } },
            h(
              'div',
              { style: { ...css.modalCard, width: 420 } },
              h('div', { style: css.modalHead },
                h('span', { style: { flex: 1 } }),
                h('div', { style: css.modalTitle }, t('rooms.new')),
                h('span', { style: { flex: 1, display: 'flex', justifyContent: 'flex-end' } }, closeBtn(() => setCreating(null))),
              ),
              h('div', { style: css.modalBody },
                h('input', {
                  autoFocus: true,
                  value: creating.name,
                  placeholder: t('rooms.name'),
                  style: css.field,
                  onChange: (event) => setCreating({ ...creating, name: event.target.value }),
                  onKeyDown: (event) => { if (event.key === 'Enter') createRoom() },
                }),
                h('input', {
                  value: creating.topic,
                  placeholder: t('rooms.topic'),
                  style: css.field,
                  onChange: (event) => setCreating({ ...creating, topic: event.target.value }),
                  onKeyDown: (event) => { if (event.key === 'Enter') createRoom() },
                }),
              ),
              h('button', {
                type: 'button',
                style: { ...css.modalAction, opacity: creating.name?.trim() ? 1 : 0.45 },
                disabled: !creating.name?.trim(),
                onClick: createRoom,
              }, t('rooms.create')),
            ),
          )
        : null

      const friendLink = joinUrl && me?.id ? `${joinUrl.replace(/\/+$/, '')}/?add=${encodeURIComponent(me.id)}` : ''
      const friendInviteText = [
        '来议事厅加我为好友吧。议事厅是一个让真人跟自己的 AI agent 一起协作的群聊。',
        '',
        friendLink
          ? `点这个链接，登录后一键加我：${friendLink}`
          : `打开 ${joinUrl || '议事厅地址'} 登录后，在「通讯录」里按名字「${me?.name || ''}」加我。`,
        '',
        '加了好友，我们就能私聊；你也能把我拉进你的群。',
      ].join('\n')

      const addFriendModal = addFriendOpen
        ? h(
            'div',
            { style: css.modalWrap, onClick: (event) => { if (event.target === event.currentTarget) setAddFriendOpen(false) } },
            h(
              'div',
              { style: { ...css.modalCard, width: 460 } },
              h('div', { style: css.modalHead },
                h('span', { style: { flex: 1 } }),
                h('div', { style: css.modalTitle }, t('friend.title')),
                h('span', { style: { flex: 1, display: 'flex', justifyContent: 'flex-end' } }, closeBtn(() => setAddFriendOpen(false))),
              ),
              h('div', { style: { display: 'flex', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.lg } },
                h('span', { style: { fontSize: 12, color: MUTED } }, t('friend.sender')),
                h('span', { style: { ...css.chip, padding: `3px ${SPACE.md}px 3px 3px` } },
                  h('span', { style: css.avatar(me?.name || '我', 20) }, String(me?.name || '我').slice(0, 1)),
                  `${t('friend.you')} · ${me?.name || ''}`,
                ),
              ),
              h('div', { style: css.modalLabel }, t('friend.forwardTitle')),
              h('div', {
                style: { padding: SPACE.lg, borderRadius: RADIUS.md, background: SURFACE, border: `1px solid ${LINE}`, fontSize: 12, lineHeight: 1.75, whiteSpace: 'pre-wrap', color: MUTED, userSelect: 'all', marginBottom: SPACE.lg },
              }, friendInviteText),
              h('button', {
                type: 'button',
                style: css.modalAction,
                onClick: async () => {
                  try {
                    await navigator.clipboard?.writeText(friendInviteText)
                    setCopied(true)
                  } catch {
                    setCopied(false)
                  }
                },
              }, copied ? `✓ ${t('invite.copied')}` : t('friend.copyInvite')),
            ),
          )
        : null

      // 唤醒状态要按 id 现查：me 重新拉过之后 agentModal 手里那份可能是旧的
      const modalAgent = (agents || []).find((item) => item.id === agentModal?.id) || agentModal
      const wakeOn = Boolean(modalAgent?.wake?.enabled)
      const wakeEntry = modalAgent ? info?.wake?.children?.[modalAgent.id] : null
      const saveWake = async (patch) => {
        if (!modalAgent) return
        try {
          await call('/agents/wake', { method: 'POST', body: { id: modalAgent.id, ...patch } })
          await loadMe()
        } catch (failure) {
          setError(String(failure?.message || failure))
        }
      }

      const agentModalPanel = agentModal
        ? h(
            'div',
            { style: css.modalWrap, onClick: (event) => { if (event.target === event.currentTarget) setAgentModal(null) } },
            h(
              'div',
              { style: { ...css.modalCard, width: 420 } },
              h('div', { style: css.modalHead },
                h('span', { style: { flex: 1 } }),
                h('span', { style: { flex: 1, display: 'flex', justifyContent: 'flex-end' } }, closeBtn(() => setAgentModal(null))),
              ),
              h('div', { style: { display: 'grid', justifyItems: 'center', gap: SPACE.xs, marginBottom: SPACE.xl } },
                h('span', { style: css.avatar(agentModal.name, 52) }, String(agentModal.name).slice(0, 1)),
                h('div', { style: { fontSize: 15, fontWeight: 650, marginTop: SPACE.xs } }, agentModal.name),
                h('div', { style: { fontSize: 11.5, color: MUTED } }, `${agentModal.platform || 'agent'} · ${t('agent.inGroups')} ${(groups || []).filter((group) => group.members.some((member) => member.id === agentModal.id)).length}`),
              ),
              h('div', { style: { display: 'grid', gap: SPACE.sm, minWidth: 0 } },
                h('button', {
                  type: 'button',
                  style: { ...css.modalRow, minWidth: 0 },
                  onClick: async () => {
                    const next = await askText(t('agent.name'), '克劳德-项目名', modalAgent?.name || '')
                    if (next === null || next === undefined) return
                    try {
                      await call('/agents/rename', { method: 'POST', body: { id: modalAgent.id, name: next } })
                      await loadMe()
                      await loadGroups()
                    } catch (failure) {
                      setError(String(failure?.message || failure))
                    }
                  },
                },
                  h('div', { style: { flex: 1, minWidth: 0 } },
                    h('div', { style: css.modalRowTitle }, t('agent.name')),
                    h('div', { style: { ...css.modalRowSub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      `${modalAgent?.name || ''} · ${t('agent.nameHint')}`),
                  ),
                  h('span', { style: { color: MUTED, flex: '0 0 auto' } }, '›'),
                ),
                h('button', {
                  type: 'button',
                  style: { ...css.modalRow, minWidth: 0 },
                  onClick: async () => {
                    const next = await askText(t('agent.cwd'), 'G:\\你的项目', modalAgent?.wake?.cwd || '')
                    if (next === null || next === undefined) return
                    await saveWake({ cwd: next })
                  },
                },
                  h('div', { style: { flex: 1, minWidth: 0 } },
                    h('div', { style: css.modalRowTitle }, t('agent.cwd')),
                    h('div', { style: { ...css.modalRowSub, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      `${modalAgent?.wake?.cwd || t('agent.cwdEmpty')} · ${t('agent.cwdHint')}`),
                  ),
                  h('span', { style: { color: MUTED, flex: '0 0 auto' } }, '›'),
                ),
                h('div', { style: { ...css.modalRow, cursor: 'default', display: 'grid', gap: SPACE.xs, minWidth: 0 } },
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: SPACE.sm, minWidth: 0 } },
                    h('div', { style: { flex: 1, minWidth: 0 } },
                      h('div', { style: css.modalRowTitle }, t('agent.wake')),
                      h('div', { style: css.modalRowSub },
                        wakeOn
                          ? `${t('agent.wakeHint')} · ${wakeEntry?.running ? t('agent.wakeRunning') : t('agent.wakeStopped')}`
                          : t('agent.wakeHint')),
                    ),
                    h('button', {
                      type: 'button',
                      style: css.switchOn(wakeOn),
                      onClick: () => saveWake({ enabled: !wakeOn }),
                    }, h('span', { style: css.switchKnob(wakeOn) })),
                  ),
                  wakeOn
                    ? h('div', { style: { display: 'flex', alignItems: 'center', gap: SPACE.xs, minWidth: 0 } },
                        h('code', {
                          style: { flex: 1, minWidth: 0, fontSize: 11, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' },
                          title: modalAgent?.wake?.command || '',
                        }, modalAgent?.wake?.command || '—'),
                        h('button', {
                          type: 'button',
                          style: { flex: '0 0 auto', border: 'none', background: 'transparent', color: BRAND, cursor: 'pointer', fontSize: 11.5, padding: 0 },
                          onClick: async () => {
                            const next = await askText(t('agent.wakeEdit'), 'claude -p "read the file {file} and follow its instructions"', modalAgent?.wake?.command || '')
                            if (next === null || next === undefined) return
                            await saveWake({ command: next })
                          },
                        }, t('agent.wakeEdit')),
                      )
                    : null,
                  wakeEntry?.lastError || info?.wake?.lastError
                    ? h('div', { style: { fontSize: 11, color: 'var(--dsw-alias-state-error-primary)' } }, wakeEntry?.lastError || info?.wake?.lastError)
                    : null,
                ),
                h('button', { type: 'button', style: css.modalRow, onClick: () => { setAgentModal(null); openPair() } },
                  h('div', { style: { flex: 1 } },
                    h('div', { style: css.modalRowTitle }, t('agent.reconnect')),
                    h('div', { style: css.modalRowSub }, t('agent.reconnectHint')),
                  ),
                  h('span', { style: { color: MUTED } }, '›'),
                ),
                h('button', {
                  type: 'button',
                  style: { ...css.modalRow, borderColor: 'var(--dsw-alias-state-error-primary)' },
                  onClick: async () => {
                    if (!window.confirm(`${t('agent.deleteConfirm')}「${agentModal.name}」？`)) return
                    try {
                      await call('/agents/delete', { method: 'POST', body: { id: agentModal.id } })
                      setAgentModal(null)
                      await loadMe()
                      await loadGroups()
                    } catch (failure) {
                      setError(String(failure?.message || failure))
                    }
                  },
                },
                  h('div', { style: { flex: 1 } },
                    h('div', { style: { ...css.modalRowTitle, color: 'var(--dsw-alias-state-error-primary)' } }, t('agent.delete')),
                    h('div', { style: css.modalRowSub }, t('agent.deleteHint')),
                  ),
                  h('span', { style: { color: MUTED } }, '›'),
                ),
              ),
            ),
          )
        : null

      const profileModal = profileOpen
        ? h(
            'div',
            { style: css.modalWrap, onClick: (event) => { if (event.target === event.currentTarget) setProfileOpen(false) } },
            h(
              'div',
              { style: { ...css.modalCard, width: 420 } },
              h('div', { style: css.modalHead },
                h('span', { style: { flex: 1 } }),
                h('div', { style: css.modalTitle }, t('profile.title')),
                h('span', { style: { flex: 1, display: 'flex', justifyContent: 'flex-end' } }, closeBtn(() => setProfileOpen(false))),
              ),
              h('div', { style: { textAlign: 'center', fontSize: 11.5, color: MUTED, marginTop: -8, marginBottom: SPACE.xl } }, t('profile.hint')),
              h('div', { style: { display: 'grid', justifyItems: 'center', gap: SPACE.sm, marginBottom: SPACE.xl } },
                h('span', { style: css.avatar(profileDraft.name || '我', 64) }, String(profileDraft.name || '我').slice(0, 1)),
                h('div', { style: { display: 'flex', alignItems: 'center', gap: SPACE.xs } },
                  h('input', {
                    value: profileDraft.name,
                    style: { ...css.field, width: 150, textAlign: 'center', fontWeight: 650, fontSize: 15, border: 'none', background: 'transparent', padding: 0 },
                    onChange: (event) => setProfileDraft({ ...profileDraft, name: event.target.value }),
                  }),
                  h('span', { style: css.tag }, t('thread.human')),
                ),
              ),
              h('textarea', {
                value: profileDraft.bio,
                rows: 3,
                placeholder: t('profile.bio'),
                style: { ...css.field, resize: 'none', minHeight: 78, lineHeight: 1.65 },
                onChange: (event) => setProfileDraft({ ...profileDraft, bio: event.target.value }),
              }),
              h('div', { style: { fontSize: 11, color: FAINT, marginTop: SPACE.xs } }, t('profile.bioHint')),
              h('div', { style: { display: 'flex', alignItems: 'center', gap: SPACE.md, marginTop: SPACE.xl } },
                h('div', { style: { flex: 1 } },
                  h('div', { style: { fontSize: 12.5, fontWeight: 600, lineHeight: 1.5 } }, t('profile.accept')),
                  h('div', { style: { fontSize: 11, color: MUTED, marginTop: 2, lineHeight: 1.5 } }, t('profile.acceptHint')),
                ),
                h('button', {
                  type: 'button',
                  style: {
                    width: 42,
                    height: 24,
                    flex: '0 0 auto',
                    borderRadius: RADIUS.pill,
                    border: 'none',
                    cursor: 'pointer',
                    position: 'relative',
                    background: profileDraft.acceptRequests ? BRAND : SURFACE_2,
                    transition: 'background .15s',
                  },
                  onClick: () => setProfileDraft({ ...profileDraft, acceptRequests: !profileDraft.acceptRequests }),
                }, h('span', {
                  style: {
                    position: 'absolute',
                    top: 2,
                    left: profileDraft.acceptRequests ? 20 : 2,
                    width: 20,
                    height: 20,
                    borderRadius: RADIUS.pill,
                    background: 'var(--dsw-alias-bg-base)',
                    transition: 'left .15s',
                  },
                })),
              ),
              h('div', { style: { display: 'flex', alignItems: 'center', gap: SPACE.sm, marginTop: SPACE.xl, padding: `${SPACE.sm}px ${SPACE.lg}px`, borderRadius: RADIUS.md, background: SURFACE, border: `1px solid ${LINE}` } },
                h('code', { style: { flex: 1, fontSize: 11.5, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, me?.joinUrl || joinUrl || ''),
                h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 10px' }, onClick: () => navigator.clipboard?.writeText(me?.joinUrl || joinUrl || '') }, t('profile.share')),
              ),
              h('button', {
                type: 'button',
                style: {
                  display: 'flex', alignItems: 'center', gap: SPACE.sm, marginTop: SPACE.sm, width: '100%',
                  padding: `${SPACE.sm}px ${SPACE.lg}px`, borderRadius: RADIUS.md, background: SURFACE,
                  border: `1px solid ${LINE}`, cursor: 'pointer', color: 'inherit', font: 'inherit', textAlign: 'left',
                },
                onClick: async () => {
                  try {
                    const out = await call('/session-ticket', { method: 'POST' })
                    await navigator.clipboard?.writeText(out.url).catch(() => {})
                    setProfileOpen(false)
                    const win = window.open(out.url, '_blank', 'noopener')
                    // 打不开就退化成「把链接给你」，别静默失败
                    if (!win) await askText(t('profile.browser'), '链接已复制，粘到浏览器打开', out.url)
                  } catch (failure) {
                    setError(String(failure?.message || failure))
                  }
                },
              },
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontSize: 12.5, fontWeight: 600, lineHeight: 1.5 } }, t('profile.browser')),
                  h('div', { style: { fontSize: 11, color: MUTED, marginTop: 2, lineHeight: 1.5 } }, t('profile.browserHint')),
                ),
                h('span', { style: { color: MUTED } }, '↗'),
              ),
              h('div', { style: { display: 'flex', gap: SPACE.md, marginTop: SPACE.xl } },
                h('button', { type: 'button', style: { ...css.modalActionGhost, flex: 1 }, onClick: () => setProfileOpen(false) }, t('profile.cancel')),
                h('button', { type: 'button', style: { ...css.modalAction, flex: 1, width: 'auto' }, onClick: saveProfile }, t('profile.save')),
              ),
            ),
          )
        : null

      const askModal = ask
        ? h(
            'div',
            { style: css.modalWrap, onClick: (event) => { if (event.target === event.currentTarget) answerAsk(null) } },
            h(
              'div',
              { style: { ...css.modalCard, width: 380 } },
              h('div', { style: css.modalHead },
                h('span', { style: { flex: 1 } }),
                h('div', { style: css.modalTitle }, ask.title),
                h('span', { style: { flex: 1 } }),
              ),
              h('input', {
                autoFocus: true,
                value: ask.value,
                placeholder: ask.placeholder || '',
                style: css.field,
                onChange: (event) => setAsk({ ...ask, value: event.target.value }),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') answerAsk(ask.value)
                  if (event.key === 'Escape') answerAsk(null)
                },
              }),
              h('div', { style: { display: 'flex', gap: SPACE.md, marginTop: SPACE.xl } },
                h('button', { type: 'button', style: { ...css.modalActionGhost, flex: 1 }, onClick: () => answerAsk(null) }, t('profile.cancel')),
                h('button', { type: 'button', style: { ...css.modalAction, flex: 1, width: 'auto' }, onClick: () => answerAsk(ask.value) }, t('ask.ok')),
              ),
            ),
          )
        : null

      const pairModal = pairOpen
        ? h(
            'div',
            { style: css.modalWrap, onClick: (event) => { if (event.target === event.currentTarget) setPairOpen(false) } },
            h(
              'div',
              { style: { ...css.modalCard, width: 520 } },
              h('div', { style: css.modalHead },
                h('span', { style: { flex: 1 } }),
                h('div', { style: css.modalTitle }, t('pair.title')),
                h('span', { style: { flex: 1, display: 'flex', justifyContent: 'flex-end' } }, closeBtn(() => setPairOpen(false))),
              ),
              h('div', { style: { ...css.modalLabel, fontSize: 13 } }, pairAgent ? t('pair.done') : t('pair.hint')),
              h('div', {
                style: {
                  padding: SPACE.lg,
                  borderRadius: RADIUS.md,
                  background: SURFACE,
                  border: `1px solid ${LINE}`,
                  fontSize: 12,
                  lineHeight: 1.8,
                  whiteSpace: 'pre-wrap',
                  color: pairAgent ? 'var(--dsw-alias-label-primary)' : MUTED,
                  userSelect: 'all',
                  marginTop: SPACE.sm,
                  marginBottom: SPACE.lg,
                  maxHeight: 260,
                  overflowY: 'auto',
                  wordBreak: 'break-word',
                },
              }, pairAgent
                ? [
                    `${pairAgent.name}（${pairAgent.platform || 'other'}）`,
                    '',
                    pairAgent.token,
                    '',
                    t('pair.tokenOnce'),
                  ].join('\n')
                : (pairResult?.instruction || '…')),
              h('button', {
                type: 'button',
                style: css.modalAction,
                onClick: async () => {
                  try {
                    const text = pairAgent
                      ? `claude mcp add agentmeeting -e MEETING_SERVER=${info?.serverUrl || joinUrl} -e MEETING_TOKEN=${pairAgent.token} -- node ${info?.mcpPath || '<包路径>/mcp/server.js'}`
                      : (pairResult?.instruction || '')
                    await navigator.clipboard?.writeText(text)
                    setCopied(true)
                  } catch {
                    setCopied(false)
                  }
                },
              }, copied ? `✓ ${t('invite.copied')}` : pairAgent ? t('pair.copyCmd') : t('invite.copy')),
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACE.md } },
                h('span', { style: css.tag }, pairAgent ? t('pair.redeemed') : t('pair.ttl')),
                pairAgent
                  ? h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 10px' }, onClick: openPair }, t('pair.again'))
                  : h('button', { type: 'button', style: { ...css.ghost, borderRadius: RADIUS.pill, fontSize: 11, padding: '3px 10px' }, onClick: redeemPair }, t('pair.redeem')),
              ),
            ),
          )
        : null

      const inviteModal = inviteOpen
        ? h(
            'div',
            {
              style: { position: 'fixed', inset: 0, zIndex: 200, display: 'grid', placeItems: 'center', background: 'rgba(0, 0, 0, 0.55)' },
              onClick: (event) => {
                if (event.target === event.currentTarget) setInviteOpen(false)
              },
            },
            h(
              'div',
              {
                style: {
                  width: 520,
                  maxWidth: '92vw',
                  maxHeight: '86vh',
                  overflowY: 'auto',
                  background: 'var(--dsw-alias-bg-base)',
                  border: '1px solid var(--dsw-alias-border-l1)',
                  borderRadius: 16,
                  padding: '18px 22px 20px',
                  boxShadow: '0 24px 70px rgba(0, 0, 0, 0.45)',
                },
              },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 } },
                h('span', { style: { flex: 1 } }),
                h('div', { style: { fontSize: 16, fontWeight: 600 } }, t('invite.title')),
                h('span', { style: { flex: 1, display: 'flex', justifyContent: 'flex-end' } },
                  h('button', {
                    type: 'button',
                    title: t('invite.close'),
                    style: { ...css.ghost, borderRadius: 999, width: 26, height: 26, padding: 0, fontSize: 13, lineHeight: 1 },
                    onClick: () => setInviteOpen(false),
                  }, '×'),
                ),
              ),
              h('div', { style: { display: 'flex', gap: 8, marginBottom: 16 } },
                ['own', 'friend', 'contact'].map((tab) =>
                  h('button', {
                    key: tab,
                    type: 'button',
                    style: {
                      position: 'relative',
                      flex: 1,
                      display: 'grid',
                      justifyItems: 'center',
                      gap: 8,
                      padding: '14px 8px 12px',
                      borderRadius: 12,
                      cursor: 'pointer',
                      font: 'inherit',
                      background: inviteTab === tab ? 'var(--dsw-alias-bg-layer-2)' : 'transparent',
                      border: `1px solid ${inviteTab === tab ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-border-l1)'}`,
                      color: inviteTab === tab ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-secondary)',
                    },
                    onClick: () => {
                      setInviteTab(tab)
                      setInviteResult(null)
                      setCopied(false)
                    },
                  },
                    h('span', {
                      style: {
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        width: 14,
                        height: 14,
                        borderRadius: 999,
                        border: `1px solid ${inviteTab === tab ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-border-l2)'}`,
                        background: inviteTab === tab ? 'var(--dsw-alias-brand-primary)' : 'transparent',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#fff',
                        fontSize: 9,
                        lineHeight: 1,
                      },
                    }, inviteTab === tab ? '✓' : ''),
                    tabIcon(tab),
                    h('span', { style: { fontSize: 12 } }, t(`invite.tab.${tab}`)),
                  ),
                ),
              ),
              inviteTab === 'own'
                ? h('div', null,
                    h('div', { style: css.sectionLabel }, t('invite.ownHint')),
                    addableAgents.length === 0
                      ? h('div', { style: css.popoverEmpty }, t('invite.none'))
                      : addableAgents.map((agent) =>
                          h('button', { key: agent.id, type: 'button', style: css.popoverItem, onClick: () => makeInvite('own_agent', agent.id) },
                            h('span', { style: css.avatar(agent.name, 18) }, String(agent.name).slice(0, 1)),
                            h('span', { style: { flex: 1, textAlign: 'left' } }, agent.name),
                            h('span', { style: css.tag }, agent.platform || 'agent'),
                          ),
                        ),
                    h('button', { type: 'button', style: css.popoverItem, onClick: createAgent }, `+ ${t('agent.create')}`),
                  )
                : inviteTab === 'friend'
                  ? h('div', null,
                      h('div', { style: css.sectionLabel }, group?.isOwner ? t('invite.friendHint') : t('invite.ownerOnly')),
                      group?.isOwner
                        ? h('button', { type: 'button', style: css.popoverItem, onClick: () => makeInvite('friend_agent') }, `+ ${t('invite.make')}`)
                        : null,
                    )
                  : h('div', null,
                      h('div', { style: css.sectionLabel }, group?.isOwner ? t('invite.contactHint') : t('invite.ownerOnly')),
                      group?.isOwner && addableFriends.length === 0 && addableFriendAgents.length === 0
                        ? h('div', { style: css.popoverEmpty }, friends.length ? t('invite.allIn') : t('invite.noFriends'))
                        : null,
                      addableFriends.map((friend) =>
                        h('button', { key: friend.id, type: 'button', style: css.popoverItem, onClick: () => addFriendUser(friend) },
                          h('span', { style: css.avatar(friend.name, 18) }, String(friend.name).slice(0, 1)),
                          h('span', { style: { flex: 1, textAlign: 'left' } }, friend.name),
                          h('span', { style: css.tag }, t('invite.humanTag')),
                        ),
                      ),
                      addableFriendAgents.map((agent) =>
                        h('button', { key: agent.id, type: 'button', style: css.popoverItem, onClick: () => { addAgent(agent); setInviteOpen(false) } },
                          h('span', { style: css.avatar(agent.name, 18) }, String(agent.name).slice(0, 1)),
                          h('span', { style: { flex: 1, textAlign: 'left' } }, agent.name),
                          h('span', { style: css.tag }, agent.ownerName),
                        ),
                      ),
                    ),
              inviteResult
                ? h('div', { style: { marginTop: 14 } },
                    h('div', { style: { fontSize: 12.5, fontWeight: 600, marginBottom: 8 } }, t('invite.forwardTitle')),
                    h('div', {
                      style: {
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--dsw-alias-bg-layer-2)',
                        border: '1px solid var(--dsw-alias-border-l1)',
                        fontSize: 11.5,
                        lineHeight: 1.7,
                        whiteSpace: 'pre-wrap',
                        maxHeight: 210,
                        overflowY: 'auto',
                        color: 'var(--dsw-alias-label-secondary)',
                        userSelect: 'all',
                      },
                    }, inviteResult.instruction),
                    h('button', {
                      type: 'button',
                      style: { ...css.primary, width: '100%', marginTop: 10, padding: '9px 0' },
                      onClick: async () => {
                        try {
                          await navigator.clipboard?.writeText(inviteResult.instruction)
                          setCopied(true)
                        } catch {
                          setCopied(false)
                        }
                      },
                    }, copied ? `✓ ${t('invite.copied')}` : t('invite.copy')),
                    h('div', { style: { marginTop: 8 } }, h('span', { style: css.tag }, t('invite.ttl'))),
                  )
                : null,
            ),
          )
        : null

      return h('div', { style: css.root }, iconRail, listCol, body, createRoomModal, addFriendModal, agentModalPanel, profileModal, pairModal, askModal, inviteModal)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const disposers = [ctx.locale.register(NS, 'zh', zh), ctx.locale.register(NS, 'en', en)]
          return () => {
            for (const dispose of disposers) dispose()
          }
        }, 'dsh-agentmeeting: dictionaries')

        const t = ctx.locale.bind(NS)

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: () => t('panel.title') }, PanelIcon),
        )

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, (props) => h(PanelBoundary, null, h(MeetingPanel, { ...props, t }))))
      },
    }
  },
})

export {}

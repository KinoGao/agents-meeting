// 面板渲染冒烟：用假 React 把 client.js 真跑一遍，专测「输入框里 @ 弹层打开时」。
//
// 为什么需要它：面板一旦在渲染期抛错，React 会把整块内容卸载，用户看到的就是
// 「一点就整片黑」，连错在哪都不知道。这个测试能抓到那类错，比如：
//   ReferenceError: Cannot access 'mentionItems' before initialization
// 也就是「渲染时用了声明在后面还没初始化的 const」。
//
// 用法：node plugin/test-panel.js
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const file = fileURLToPath(new URL('./client.js', import.meta.url))
const source = readFileSync(file, 'utf8')

let captured = null
const sandbox = {
  window: {
    __ModuleLoader__: {
      load({ id, factory }) {
        captured = { id, factory }
      },
    },
  },
  console,
}
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(source, sandbox)

if (!captured) throw new Error('模块没有注册到 __ModuleLoader__')

let stateIndex = 0
const forced = {}

class FakeComponent {
  constructor(props) {
    this.props = props
    this.state = {}
  }

  setState() {}
}

const React = {
  createElement(type, props, ...children) {
    return { type, props: { ...(props || {}), children: children.length <= 1 ? children[0] : children } }
  },
  useState(initial) {
    const index = stateIndex++
    const value = index in forced ? forced[index] : typeof initial === 'function' ? initial() : initial
    return [value, () => {}]
  },
  useEffect() {},
  useLayoutEffect() {},
  useCallback(fn) {
    return fn
  },
  useMemo(fn) {
    return fn()
  },
  useRef(value) {
    return { current: value }
  },
  Component: FakeComponent,
}

const mod = captured.factory((name) => {
  if (name === 'react') return React
  throw new Error(`意外的依赖：${name}`)
})

const dicts = {}
const slots = {}
const ctx = {
  effect(fn) {
    fn()
  },
  // 用真的中文词典，而不是把 key 原样返回：否则测出来的是 'mention.group.agent' 这种东西
  locale: {
    register(ns, lang, table) {
      if (lang === 'zh') dicts[ns] = table
      return () => {}
    },
    bind: (ns) => (key) => dicts[ns]?.[key] ?? key,
  },
  slots: {
    inject(_name, fn) {
      fn()
    },
    register({ name, key }, component) {
      slots[`${name}:${key}`] = component
      return () => {}
    },
  },
}

mod.apply(ctx)

const render = slots['main:agentmeeting']
if (!render) throw new Error('main 槽没有注册')

function expand(element) {
  if (element === null || element === undefined || typeof element === 'boolean') return null
  if (Array.isArray(element)) return element.map(expand)
  if (typeof element !== 'object') return element
  const { type, props } = element
  if (typeof type === 'function') {
    if (type.prototype instanceof FakeComponent) {
      const instance = new type(props)
      return expand(instance.render())
    }
    return expand(type(props))
  }
  return { type, props: { ...props, children: expand(props.children) } }
}

function run(label, setup) {
  stateIndex = 0
  for (const key of Object.keys(forced)) delete forced[key]
  if (setup) setup()
  const tree = expand(render({}))
  console.log(`✓ ${label}`)
  return tree
}

run('普通渲染')

// 状态顺序（useState 调用次序）里：6=group 7=draft 18=mention
const tree = run('@ 弹层渲染', () => {
  forced[6] = {
    id: 'g1',
    name: '测试群',
    topic: '',
    isOwner: true,
    count: 1,
    unread: 0,
    members: [
      { id: 'm1', kind: 'agent', name: 'Lead 的 Claude' },
      { id: 'h1', kind: 'human', name: '我' },
    ],
  }
  forced[4] = 'g1'
  forced[7] = '@L'
  forced[18] = { query: 'L', start: 0, cursor: 2, index: 0 }
})

const dump = JSON.stringify(tree)
if (!dump.includes('Lead 的 Claude')) {
  console.error('✗ 候选里没找到房间成员')
  process.exit(1)
}
console.log('✓ 候选里包含房间成员「Lead 的 Claude」')

// @ 补全要分组：全体 / AGENT / 真人，别混成一列
const mentionGrouped = textOf(tree)
if (!mentionGrouped.includes('AGENT')) {
  console.error('✗ @ 补全没有分组标题（AGENT）')
  process.exit(1)
}
const allGroups = run('@ 补全：不输入时的分组', () => {
  forced[6] = {
    id: 'g1', name: '测试群', topic: '', isOwner: true, count: 1, unread: 0,
    members: [
      { id: 'm1', kind: 'agent', name: 'Lead 的 Claude' },
      { id: 'h1', kind: 'human', name: '我' },
    ],
  }
  forced[4] = 'g1'
  forced[7] = '@'
  forced[18] = { query: '', start: 0, cursor: 1, index: 0 }
})
const allText = textOf(allGroups)
for (const label of ['全体', 'AGENT', '真人']) {
  if (!allText.includes(label)) {
    console.error(`✗ @ 补全缺少分组「${label}」`)
    process.exit(1)
  }
}
console.log('✓ @ 补全按 全体 / AGENT / 真人 分组')

// 第三条：消息正文里的 @名字 要渲染成标签（不是纯文本）
const withMessage = run('正文 @ 标签渲染', () => {
  forced[6] = {
    id: 'g1',
    name: '测试群',
    topic: '',
    isOwner: true,
    count: 1,
    unread: 0,
    members: [
      { id: 'm1', kind: 'agent', name: 'Lead 的 Claude' },
      { id: 'h1', kind: 'human', name: '我' },
    ],
  }
  forced[4] = 'g1'
  forced[5] = [
    { seq: 1, authorId: 'h1', authorName: '我', authorKind: 'human', text: '@Lead 的 Claude 这两个数字查一下', verification: null },
    { seq: 2, authorId: 'h1', authorName: '我', authorKind: 'human', text: '@所有agent 各自报一下平台', verification: null },
  ]
})

const dump2 = JSON.stringify(withMessage)
// 正文里的 @ 标签：圆角胶囊 + 品牌色。按样式特征数，别写死具体色值（改主题会变）
function countChips(node) {
  if (!node || typeof node !== 'object') return 0
  if (Array.isArray(node)) return node.reduce((sum, item) => sum + countChips(item), 0)
  let total = 0
  const style = node.props?.style
  if (style && style.borderRadius === 999 && style.color === 'var(--dsw-alias-brand-primary)') total += 1
  return total + countChips(node.props?.children)
}
const chips = countChips(withMessage)
if (chips < 2) {
  console.error(`✗ 正文里的 @ 没有变成标签（找到 ${chips} 个）\n${dump2.slice(0, 400)}`)
  process.exit(1)
}
console.log(`✓ 正文里的 @ 变成标签（${chips} 处）`)

// 气泡对齐：自己发的靠右（row-reverse），别人的靠左
const groupFixture = {
  id: 'g1',
  name: '群一',
  topic: '',
  kind: 'group',
  isOwner: true,
  count: 2,
  unread: 0,
  members: [
    { id: 'h1', kind: 'human', name: '我' },
    { id: 'a2', kind: 'agent', name: 'Kino Codex' },
  ],
}

const aligned = run('气泡左右分边', () => {
  forced[0] = { id: 'h1', name: '我' }
  forced[3] = [groupFixture]
  forced[4] = 'g1'
  forced[5] = [
    { seq: 1, authorId: 'a2', authorName: 'Kino Codex', authorKind: 'agent', text: '别人发的', verification: null },
    { seq: 2, authorId: 'h1', authorName: '我', authorKind: 'human', text: '自己发的', verification: null },
  ]
  forced[6] = groupFixture
})

function countNodes(node, predicate) {
  if (!node || typeof node !== 'object') return 0
  if (Array.isArray(node)) return node.reduce((sum, item) => sum + countNodes(item, predicate), 0)
  let total = predicate(node) ? 1 : 0
  return total + countNodes(node.props?.children, predicate)
}

const rightAligned = countNodes(aligned, (node) => node.props?.style?.flexDirection === 'row-reverse')
const bubbles = countNodes(aligned, (node) => node.props?.style && node.props.style.borderTopLeftRadius !== undefined)
console.log(`  靠右的气泡：${rightAligned}，气泡总数：${bubbles}`)
if (rightAligned !== 1 || bubbles < 2) {
  console.error('✗ 气泡左右分边不对（期望：2 个气泡，其中 1 个靠右）')
  process.exit(1)
}
console.log('✓ 自己的消息靠右、别人的靠左')

// 第五条：接入 agent 的配对码弹层（22 replyTarget / 23 pairOpen / 24 pairResult）
run('接入 agent 弹层', () => {
  forced[23] = true
  forced[24] = { code: 'ABCD-EFGH', expiresAt: '2026-11-14T22:30:00Z', instruction: '帮我接入议事厅：POST http://127.0.0.1:8790/api/pair …' }
})
// 状态顺序：0 me 1 agents 2 friends 3 groups 4 activeId 5 messages 6 group 7 draft
// … 16 directory 17 joinUrl 18 mention 19 listTab 20 addFriendOpen 21 agentModal
run('通讯录 tab + agent 弹层', () => {
  forced[1] = [{ id: 'a1', name: 'Kino Codex', platform: 'codex' }]
  forced[2] = [{ id: 'u3', name: '李四', agents: [] }]
  forced[3] = [{ id: 'g1', name: '群一', topic: '', kind: 'group', isOwner: true, count: 0, unread: 0, members: [] }]
  forced[4] = 'g1'
  forced[5] = [{ seq: 1, authorId: 'h1', authorName: '我', authorKind: 'human', text: '你好', verification: null }]
  forced[6] = { id: 'g1', name: '群一', topic: '', kind: 'group', isOwner: true, count: 1, unread: 0, members: [{ id: 'h1', kind: 'human', name: '我' }] }
  forced[16] = [{ id: 'u2', name: '张三', isFriend: false, agents: [{ id: 'a2', name: '张三的 Cursor', platform: 'cursor' }] }]
  forced[17] = 'http://192.168.0.115:8790'
  forced[19] = 'contacts'
  forced[21] = { id: 'a1', name: 'Kino Codex', platform: 'codex' }
})

// 唤醒开关：agent 详情里要能真的开关「被 @ 自动叫醒」，并把当前命令显示出来
const wakePanel = run('agent 弹层：唤醒开关', () => {
  forced[1] = [{
    id: 'a1',
    name: 'Kino Codex',
    platform: 'codex',
    wake: { enabled: true, command: 'codex exec "read the file {file} and follow its instructions"', every: 30 },
  }]
  forced[3] = [{ id: 'g1', name: '群一', topic: '', kind: 'group', isOwner: true, count: 0, unread: 0, members: [] }]
  forced[4] = 'g1'
  forced[19] = 'contacts'
  forced[21] = { id: 'a1', name: 'Kino Codex', platform: 'codex' }
})

const wakeSwitches = countNodes(wakePanel, (node) => node.props?.style?.width === 42 && node.props?.style?.height === 24)
const wakeCommand = countNodes(wakePanel, (node) => node.type === 'code' && String(node.props?.children || '').includes('codex exec'))
console.log(`  唤醒开关：${wakeSwitches}，命令行：${wakeCommand}`)
if (!wakeSwitches || !wakeCommand) {
  console.error('✗ agent 详情里没有唤醒开关或命令行')
  process.exit(1)
}
console.log('✓ agent 详情能开关唤醒并显示命令')

// 邀请弹层：好友本人（哪怕他还没有 agent）也要能拉进群。
// 以前「从通讯录添加」只列好友的 agent，好友没接 agent 时列表是空的，看着像「有好友也拉不进来」。
function textOf(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (typeof node !== 'object') return ''
  return textOf(node.props?.children)
}

const invitePanel = run('邀请弹层：好友能拉', () => {
  forced[0] = { id: 'h1', name: 'kino', kind: 'user', bio: '', acceptRequests: true, joinUrl: 'http://x' }
  forced[2] = [{ id: 'u9', name: '张三', agents: [] }]
  forced[3] = [{ id: 'g1', name: '群一', topic: '', kind: 'group', isOwner: true, count: 0, unread: 0, members: [] }]
  forced[4] = 'g1'
  forced[6] = {
    id: 'g1', name: '群一', topic: '', kind: 'group', isOwner: true, count: 0, unread: 0,
    members: [{ id: 'h1', kind: 'human', name: 'kino' }],
  }
  forced[10] = true
  forced[11] = 'contact'
})

const inviteText = textOf(invitePanel)
console.log(`  通讯录 tab 里出现好友：${inviteText.includes('张三')}`)
if (!inviteText.includes('张三')) {
  console.error('✗ 好友没有出现在「从通讯录添加」里（好友没 agent 时拉不进来）')
  process.exit(1)
}
console.log('✓ 好友本人能被拉进群')

// 被 @ 了还没回：应该出现「正在回复…」那一行（状态 35 = pendingAgents，加在最后不挤别人的位置）
const typingTree = run('正在回复状态', () => {
  forced[6] = {
    id: 'g1', name: '测试群', topic: '', isOwner: true, count: 0, unread: 0,
    members: [{ id: 'm1', kind: 'agent', name: '克劳德' }, { id: 'h1', kind: 'human', name: '我' }],
  }
  forced[4] = 'g1'
  forced[5] = []
  forced[35] = [{ id: 'm1', name: '克劳德', since: Date.now() }]
})
const typingText = textOf(typingTree)
console.log(`  正在回复文案：${typingText.includes('正在回复')}`)
if (!typingText.includes('正在回复')) {
  console.error('✗ 没有渲染「正在回复」行')
  process.exit(1)
}
console.log('✓ 被 @ 后显示「正在回复」')

// 第六条：个人资料弹层（25 profileOpen / 26 profileDraft）
run('个人资料弹层', () => {
  forced[0] = { id: 'h1', name: 'Kino', kind: 'user', bio: '做量化的', acceptRequests: true, joinUrl: 'http://192.168.0.115:8790' }
  forced[25] = true
  forced[26] = { name: 'Kino', bio: '做量化的', acceptRequests: true }
})

// 第七条：群信息抽屉（27 infoOpen）
run('群信息抽屉', () => {
  forced[0] = { id: 'h1', name: 'Kino', kind: 'user' }
  forced[3] = [groupFixture]
  forced[4] = 'g1'
  forced[5] = [{ seq: 1, authorId: 'a2', authorName: 'Kino Codex', authorKind: 'agent', text: '你好', verification: null }]
  forced[6] = { ...groupFixture, topic: '开发项目助手', createdAt: '2026-11-14T07:25:52.868Z', publicJoin: false, pinned: false, muted: false }
  forced[27] = true
})

// 第八条：群被解散 / 被移出后，左边空了，右边不能还显示旧消息
const dissolved = run('群没了就退回空态', () => {
  forced[3] = []
  forced[4] = null
  forced[5] = []
  forced[6] = { ...groupFixture, name: '已经被解散的群' }
})
const dissolvedDump = JSON.stringify(dissolved)
const stillShowing = dissolvedDump.includes('已经被解散的群') || dissolvedDump.includes('别人发的')
if (stillShowing) {
  console.error('✗ 群已经没了，主区还在显示旧房间')
  process.exit(1)
}
console.log('✓ 群没了就退回空态（不残留旧消息）')

// 第九条：问一句的输入弹层（window.prompt 在 Electron 里不可用，必须走这个）
const asked = run('输入弹层', () => {
  forced[33] = { title: '给这个 agent 起个名字', placeholder: '名字', value: 'Claude Code', resolve: () => {} }
})
if (!JSON.stringify(asked).includes('给这个 agent 起个名字')) {
  console.error('✗ 输入弹层没渲染出来')
  process.exit(1)
}
console.log('✓ 输入弹层能渲染（替代 window.prompt）')

console.log('\n✓ 全部通过')

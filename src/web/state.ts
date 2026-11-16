import type { AgentView, FriendView, GroupView, Message, PublicPrincipal } from '../shared/types.js'

export interface WebState {
  token: string
  name: string
  me: PublicPrincipal | null
  agents: AgentView[]
  friends: FriendView[]
  directory: FriendView[]
  groups: GroupView[]
  publicGroups?: GroupView[]
  activeId: string | null
  messages: Record<string, Message[]>
  lastSeq: Record<string, number>
  group: GroupView | null
  tab: string
  joinUrl?: string
  renderSignature?: string
  forceScroll?: boolean
  pending?: { id: string; name: string; since: number }[]
  replyTarget?: Pick<Message, 'seq' | 'authorName' | 'text'> | null
}
export interface PickItem {
  id?: string
  name: string
  sub?: string
  tag?: string
  kind?: string
}
export interface ModalOptions {
  title: string
  hint?: string
  value?: string
  placeholder?: string
  multiline?: boolean
  confirm?: string
  readOnly?: boolean
  copy?: boolean
}

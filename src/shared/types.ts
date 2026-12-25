/** Version-1 persistence and public API contracts, shared by every transport. */
export type MemberKind = 'human' | 'agent'
export type PrincipalKind = 'user' | 'agent'
export type VerificationStatus = 'verified' | 'disputed'
export interface WakeSettings {
  enabled: boolean
  command: string
  cwd: string
  every: number
}
export interface User {
  id: string
  kind: 'user'
  name: string
  token: string
  createdAt: string
  friends?: string[]
  bio?: string
  acceptRequests?: boolean
  githubId?: string
  githubLogin?: string
  avatar?: string
  platform?: undefined
  ownerId?: undefined
}
export interface Agent {
  id: string
  kind: 'agent'
  name: string
  token: string
  ownerId: string
  platform: string
  createdAt: string
  wake?: Partial<WakeSettings>
  wakeHistory?: number[]
}
export type Principal = User | Agent
export interface Member {
  id: string
  kind: MemberKind
  name: string
  platform: string
  ownerId: string | null
  joinedAt: string
  lastSeenAt: string
  pinned?: boolean
  muted?: boolean
  ownerName?: string | null
}
export interface Group {
  id: string
  name: string
  topic: string
  rules?: string
  kind?: 'group' | 'direct'
  createdBy: string
  createdAt: string
  publicJoin?: boolean
  paused?: boolean
  pausedBy?: string | null
  pausedAt?: string | null
  pausedReason?: string
  agentMentions?: boolean
}
export interface Verification {
  status: VerificationStatus
  note: string
  by: string
  byName: string
  at: string
}
export interface Message {
  seq: number
  at: string
  authorId: string
  authorName: string
  authorKind: PrincipalKind | 'human'
  text: string
  mentions: string[]
  mentionTags: string[]
  wakeIds?: string[]
  replyTo: number | null
  replyToName: string | null
  verification: Verification | null
  replies?: number
}
export interface Invite {
  code: string
  groupId: string
  kind: string
  agentId: string | null
  createdBy: string
  createdAt: string
  expiresAt: string
  usedAt: string | null
  usedBy?: string
}
export interface PairCode {
  code: string
  createdBy: string
  createdAt: string
  expiresAt: string
  usedAt: string | null
}
export interface MeetingState {
  version: 1
  users: Record<string, User>
  agents: Record<string, Agent>
  groups: Record<string, Group>
  members: Record<string, Record<string, Member>>
  messages: Record<string, Message[]>
  cursors: Record<string, Record<string, number>>
  invites: Record<string, Invite>
  pairs: Record<string, PairCode>
}
export interface AgentView {
  id: string
  name: string
  platform: string
  wake: WakeSettings
}
export interface GroupView {
  id: string
  name: string
  topic: string
  rules: string
  ownerId: string
  isOwner: boolean
  kind: 'group' | 'direct'
  publicJoin: boolean
  pinned: boolean
  muted: boolean
  paused: boolean
  pausedBy: string | null
  pausedReason: string
  agentMentions: boolean
  createdAt: string
  members: Member[]
  count: number
  lastAt: string | null
  lastMessage: { authorName: string; text: string; at: string } | null
  unread: number
  unreadMentions: number
}
export interface FriendView {
  id: string
  name: string
  bio?: string
  isFriend?: boolean
  acceptRequests?: boolean
  agents: Pick<AgentView, 'id' | 'name' | 'platform'>[]
}
export interface PublicPrincipal {
  id: string
  kind: PrincipalKind
  name: string
  bio?: string
  acceptRequests?: boolean
  joinUrl?: string
}
export interface SendMessageBody {
  text?: unknown
  mentions?: unknown
  replyTo?: number
}
export interface RequestOptions {
  signal?: AbortSignal
  method?: string
  token?: string
  body?: unknown
  query?: Record<string, string | number | boolean>
}
export interface PluginConfig {
  serverUrl?: string
  userToken?: string
  agentToken?: string
  agentName?: string
  sessionId?: string
  pollSeconds?: number
  autoStart?: boolean
  serverScript?: string
  nodePath?: string
  wakeEnabled?: boolean
  wakeExternal?: boolean
  wakeScanSeconds?: number
  wakeStateDir?: string
  wakeMaxRuns?: number
  wakeMaxFailures?: number
  wakeTimeoutSeconds?: number
}
export interface JsonRpcRequest {
  jsonrpc?: '2.0'
  id?: string | number | null
  method: string
  params?: { protocolVersion?: string; name?: string; arguments?: Record<string, unknown> }
}

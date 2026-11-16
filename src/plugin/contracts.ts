import type { ChildProcess } from 'node:child_process'

export interface PollState {
  ticks: number
  lastTickAt: number
  lastError: string | null
  inFlight: boolean
  groups: unknown
  lastSeen: unknown
  lastTarget: unknown
  lastTargetHasFollowup: boolean | null
  lastWakeAt: number
  lastWakeError: string | null
  injected?: boolean
  authFailed?: boolean
  intervalRegistered?: boolean
  setupError?: string
}
export interface WakeChild {
  id: string
  name: string
  platform: string
  running: boolean
  pid: number | null
  restarts: number
  nextStartAt: number
  lastExit: unknown
  lastError: string | null
  log: string[]
  signature?: string
  startedAt?: number
  child?: ChildProcess | null
}

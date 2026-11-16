import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { MeetingState } from '../shared/types.js'

export function emptyState(): MeetingState {
  return { version: 1, users: {}, agents: {}, groups: {}, members: {}, messages: {}, cursors: {}, invites: {}, pairs: {} }
}

/** Never reset a corrupt database silently: starting empty would destroy it on the next write. */
export function decodeState(value: unknown): MeetingState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('State must be an object')
  const input = value as Record<string, unknown>
  if (input.version !== undefined && input.version !== 1) throw new Error('Unsupported state version')
  for (const key of ['users', 'agents', 'groups', 'members', 'messages', 'cursors', 'invites', 'pairs']) {
    const bucket = input[key]
    if (bucket !== undefined && (!bucket || typeof bucket !== 'object' || Array.isArray(bucket))) throw new Error(`Invalid state bucket: ${key}`)
  }
  const state = { ...emptyState(), ...input } as MeetingState
  for (const members of Object.values(state.members)) {
    if (!members || typeof members !== 'object' || Array.isArray(members)) throw new Error('Invalid member bucket')
    for (const member of Object.values(members)) {
      if (String(member.kind) === 'user') member.kind = 'human'
    }
  }
  for (const messages of Object.values(state.messages)) if (!Array.isArray(messages)) throw new Error('Invalid message list')
  return state
}

export class StateStore {
  readonly filename: string
  state = emptyState()
  private queue: Promise<void> = Promise.resolve()

  constructor(filename: string) { this.filename = path.resolve(filename) }

  async load(): Promise<MeetingState> {
    try {
      this.state = decodeState(JSON.parse(await fs.readFile(this.filename, 'utf8')))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error(`Cannot load state ${this.filename}`, { cause: error })
    }
    return this.state
  }

  save(): Promise<void> {
    const snapshot = JSON.stringify(this.state)
    const task = this.queue.then(async () => {
      await fs.mkdir(path.dirname(this.filename), { recursive: true })
      const temporary = `${this.filename}.tmp`
      await fs.writeFile(temporary, snapshot, { encoding: 'utf8', mode: 0o600 })
      await fs.rename(temporary, this.filename)
    })
    // Keep the queue usable after a failed write, while reporting failure to the caller.
    this.queue = task.catch(() => {})
    return task
  }

  async flush(): Promise<void> { await this.queue }
}

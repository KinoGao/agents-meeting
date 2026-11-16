import { closeSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'
import { spawn, type ChildProcess } from 'node:child_process'

export interface WakeEvent { groupId: string; seq: number }
interface GuardState { version: 1; day: string; runs: number; failures: number; cursors: Record<string, number> }
export interface GuardOptions {
  serverUrl: string
  token: string
  directory?: string
  maxRuns?: number
  maxFailures?: number
}
export function wakeFatal(message: string): Error & { exitCode: number } { return Object.assign(new Error(message), { exitCode: 78 }) }

/** One local owner per service/identity; persist admission before starting paid work. */
export class WakeGuard {
  readonly directory: string
  readonly filename: string
  private readonly lockFile: string
  private readonly nonce = randomUUID()
  private readonly maxRuns: number
  private readonly maxFailures: number
  private state: GuardState = { version: 1, day: '', runs: 0, failures: 0, cursors: {} }
  private locked = false

  constructor(options: GuardOptions) {
    this.directory = path.resolve(options.directory || process.env.MEETING_WATCH_STATE_DIR || path.join(homedir(), '.agentmeeting', 'watch'))
    const identity = createHash('sha256').update(`${options.serverUrl.replace(/\/+$/, '')}\n${options.token}`).digest('hex').slice(0, 24)
    this.filename = path.join(this.directory, `${identity}.json`)
    this.lockFile = path.join(this.directory, `${identity}.lock`)
    this.maxRuns = options.maxRuns ?? 100
    this.maxFailures = options.maxFailures ?? 3
    if (!Number.isInteger(this.maxRuns) || this.maxRuns < 1 || !Number.isInteger(this.maxFailures) || this.maxFailures < 1) throw wakeFatal('监工次数上限必须是正整数')
    mkdirSync(this.directory, { recursive: true, mode: 0o700 })
  }

  acquire(): boolean {
    if (this.locked) return this.ownsLock()
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const descriptor = openSync(this.lockFile, 'wx', 0o600)
        try { writeFileSync(descriptor, JSON.stringify({ pid: process.pid, nonce: this.nonce }), 'utf8') } finally { closeSync(descriptor) }
        this.locked = true
        try { this.load() } catch (error) { this.release(); throw error }
        return true
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
        let previous = ''
        try {
          previous = readFileSync(this.lockFile, 'utf8')
          const owner = JSON.parse(previous) as { pid?: number }
          if (!owner.pid || !Number.isInteger(owner.pid)) return false
          try { process.kill(owner.pid, 0); return false } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ESRCH') return false
          }
          if (readFileSync(this.lockFile, 'utf8') === previous) unlinkSync(this.lockFile)
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
          // A newly-created lock may still be receiving its PID. Never steal it.
          if (Date.now() - statSync(this.lockFile).mtimeMs < 10000) return false
          throw wakeFatal('监工锁文件损坏，请确认没有监工运行后清理对应 .lock 文件')
        }
      }
    }
    return false
  }

  private ownsLock(): boolean {
    try { return JSON.parse(readFileSync(this.lockFile, 'utf8')).nonce === this.nonce } catch { return false }
  }
  private load(): void {
    try {
      const value = JSON.parse(readFileSync(this.filename, 'utf8')) as GuardState
      if (value.version !== 1 || typeof value.day !== 'string' || !Number.isInteger(value.runs) || value.runs < 0 || !Number.isInteger(value.failures) || value.failures < 0 || !value.cursors || typeof value.cursors !== 'object' || Array.isArray(value.cursors) || Object.values(value.cursors).some(seq => !Number.isInteger(seq) || seq < 0)) throw new Error('Invalid watcher state')
      this.state = value
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw wakeFatal(`监工状态无法读取，已停止自动执行：${this.filename}`)
    }
  }
  private save(): void {
    if (!this.locked || !this.ownsLock()) throw wakeFatal('监工已失去身份锁，停止自动执行')
    const temporary = `${this.filename}.tmp`
    writeFileSync(temporary, JSON.stringify(this.state), { encoding: 'utf8', mode: 0o600 })
    renameSync(temporary, this.filename)
  }
  isFresh(event: WakeEvent): boolean { return event.seq > (this.state.cursors[event.groupId] || 0) }
  remember(events: WakeEvent[]): void {
    for (const event of events) this.state.cursors[event.groupId] = Math.max(event.seq, this.state.cursors[event.groupId] || 0)
    this.save()
  }
  admission(): 'daily-limit' | 'failures' | null {
    const day = new Date().toISOString().slice(0, 10)
    if (day !== this.state.day) { this.state.day = day; this.state.runs = 0; this.save() }
    if (this.state.failures >= this.maxFailures) return 'failures'
    return this.state.runs >= this.maxRuns ? 'daily-limit' : null
  }
  begin(events: WakeEvent[]): void {
    const reason = this.admission()
    if (reason) throw wakeFatal(`监工已停止自动启动：${reason}`)
    this.state.runs++
    this.remember(events)
  }
  finish(success: boolean): void { this.state.failures = success ? 0 : this.state.failures + 1; this.save() }
  resetFailures(): void { this.state.failures = 0; this.save() }
  disable(): void { this.state.failures = this.maxFailures; this.save() }
  release(): void {
    if (this.locked && this.ownsLock()) { try { unlinkSync(this.lockFile) } catch {} }
    this.locked = false
  }
}

/** Kill the entire owned shell/agent tree, including timeout and Host cleanup. */
export function terminateWakeProcess(child: ChildProcess): void {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
    killer.on('error', () => { try { child.kill() } catch {} })
  } else {
    // Commands own a detached process group. Kill it atomically so an exiting
    // shell cannot leave a descendant that ignores SIGTERM running afterward.
    // A supervisor's non-detached watcher handles SIGTERM and stops its command.
    try { process.kill(-child.pid, 'SIGKILL') } catch { try { child.kill('SIGTERM') } catch {} }
  }
}

export async function runWakeCommand(command: string, options: { cwd?: string; env?: NodeJS.ProcessEnv; timeoutMs: number; signal?: AbortSignal }): Promise<{ code: number; timedOut: boolean }> {
  if (options.signal?.aborted) throw wakeFatal('监工已停止')
  return await new Promise((resolve, reject) => {
    let timedOut = false
    const child = spawn(command, { shell: true, cwd: options.cwd, env: options.env, stdio: 'inherit', windowsHide: true, detached: process.platform !== 'win32' })
    const timer = setTimeout(() => { timedOut = true; terminateWakeProcess(child) }, options.timeoutMs)
    const abort = () => terminateWakeProcess(child)
    options.signal?.addEventListener('abort', abort, { once: true })
    const cleanup = () => { clearTimeout(timer); options.signal?.removeEventListener('abort', abort) }
    child.once('error', error => { cleanup(); reject(error) })
    child.once('close', code => { cleanup(); resolve({ code: code ?? 1, timedOut }) })
  })
}

export async function boundedFollowup(work: () => unknown, timeoutMs: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([Promise.resolve().then(work), new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(wakeFatal('Host followup 超时，停止后续自动唤醒；请先确认原任务已结束')), timeoutMs)
    })])
  } finally { if (timer) clearTimeout(timer) }
}

import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:net'
import type { RequestOptions } from '../src/shared/types.js'

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export async function freePort(): Promise<number> {
  const socket = createServer()
  await new Promise<void>((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve) })
  const address = socket.address()
  if (!address || typeof address === 'string') throw new Error('No test port')
  await new Promise<void>((resolve, reject) => socket.close(error => error ? reject(error) : resolve()))
  return address.port
}

export async function startTestServer(extraEnv: NodeJS.ProcessEnv = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), 'agents-meeting-ts-'))
  const port = await freePort()
  const base = `http://127.0.0.1:${port}`
  const filename = path.join(directory, 'state.json')
  let child: ChildProcess
  let logs = ''
  const start = async () => {
    child = spawn(process.execPath, [path.join(projectRoot, 'dist/server/server.js'), '--port', String(port), '--bind', '127.0.0.1', '--data', filename], {
      cwd: projectRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, JOIN_SECRET: '', GITHUB_CLIENT_ID: '', PUBLIC_URL: '', ALLOW_ORIGINS: '', ...extraEnv },
    })
    child.stdout?.on('data', chunk => { logs += String(chunk) })
    child.stderr?.on('data', chunk => { logs += String(chunk) })
    for (let i = 0; i < 100; i++) {
      if (child.exitCode !== null) throw new Error(`Server exited: ${logs}`)
      try { if ((await fetch(`${base}/api/auth/config`)).ok) return } catch {}
      await new Promise(resolve => setTimeout(resolve, 30))
    }
    throw new Error(`Server readiness timeout: ${logs}`)
  }
  const stop = async () => {
    if (!child || child.exitCode !== null) return
    await new Promise<void>(resolve => { child.once('exit', () => resolve()); child.kill() })
  }
  try { await start() } catch (error) { await stop(); await rm(directory, { recursive: true, force: true }); throw error }
  const api = async (pathname: string, options: RequestOptions = {}) => {
    const response = await fetch(base + pathname, { method: options.method || 'GET', headers: {
      'content-type': 'application/json', ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
    }, body: options.body === undefined ? undefined : JSON.stringify(options.body) })
    const text = await response.text()
    const data = text ? JSON.parse(text) : null
    return { status: response.status, data }
  }
  return { base, port, filename, api, restart: async () => { await stop(); await start() }, close: async () => { await stop(); await rm(directory, { recursive: true, force: true }) } }
}

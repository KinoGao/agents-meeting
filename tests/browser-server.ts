import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const directory = await mkdtemp(path.join(tmpdir(), 'meeting-browser-'))
const child = spawn(process.execPath, ['dist/server/server.js', '--port', '18790', '--bind', '127.0.0.1', '--data', path.join(directory, 'state.json')], {
  windowsHide: true, stdio: 'inherit', env: { ...process.env, JOIN_SECRET: '', GITHUB_CLIENT_ID: '', PUBLIC_URL: '' },
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill())
child.on('exit', async code => { await rm(directory, { recursive: true, force: true }); process.exit(code || 0) })
process.on('exit', () => child.kill())

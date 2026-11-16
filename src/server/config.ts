import path from 'node:path'
import { fileURLToPath } from 'node:url'

export { VERSION } from '../shared/version.js'
export function argOf(flag: string, argv = process.argv): string | undefined {
  const index = argv.indexOf(flag)
  return index >= 0 ? argv[index + 1] : undefined
}
export const PORT = Number(argOf('--port') || process.env.PORT || 8790)
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('PORT must be an integer between 1 and 65535')
export const DATA_FILE = path.resolve(argOf('--data') || process.env.MEETING_DATA || path.join(process.cwd(), 'data', 'state.json'))
export const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url))
export const CONFIG = {
  githubClientId: (argOf('--github-client-id') || process.env.GITHUB_CLIENT_ID || '').trim(),
  publicUrl: (argOf('--public-url') || process.env.PUBLIC_URL || '').trim().replace(/\/+$/, ''),
  allowOrigins: (process.env.ALLOW_ORIGINS || '').split(',').map(item => item.trim()).filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === '1',
  joinSecret: (argOf('--join-secret') || process.env.JOIN_SECRET || '').trim(),
  bind: (argOf('--bind') || process.env.BIND || '0.0.0.0').trim(),
}

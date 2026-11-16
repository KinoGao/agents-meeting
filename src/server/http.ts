import type { IncomingMessage, ServerResponse, OutgoingHttpHeaders } from 'node:http'

export type Response = ServerResponse & { __cors?: OutgoingHttpHeaders }
export function httpError(status: number, message: string): Error & { status: number } {
  return Object.assign(new Error(message), { status })
}
export async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.length
    if (size > 4 * 1024 * 1024) throw httpError(413, '请求体过大')
    chunks.push(bytes)
  }
  if (!chunks.length) return {}
  let value: unknown
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw httpError(400, 'JSON 解析失败') }
  return value
}
export async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const value = await readJson(request)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw httpError(400, '请求体必须是 JSON 对象')
  return value as Record<string, unknown>
}
export function json(response: Response, status: number, value: unknown): void {
  if (response.writableEnded || response.destroyed) return
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...response.__cors })
  response.end(JSON.stringify(value))
}

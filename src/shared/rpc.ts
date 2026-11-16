import type { JsonRpcRequest } from './types.js'

export function rpcRequest(value: unknown): JsonRpcRequest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid JSON-RPC request')
  const item = value as Record<string, unknown>
  if (typeof item.method !== 'string' || !item.method) throw new Error('JSON-RPC method is required')
  if (item.params !== undefined && (!item.params || typeof item.params !== 'object' || Array.isArray(item.params))) throw new Error('JSON-RPC params must be an object')
  if (item.id !== undefined && item.id !== null && typeof item.id !== 'string' && typeof item.id !== 'number') throw new Error('Invalid JSON-RPC id')
  return value as JsonRpcRequest
}

/** Validate tool input at both MCP transports before invoking the REST operation. */
export function validateToolInput(schema: { properties: Record<string, unknown>; required?: string[] }, value: unknown): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Tool arguments must be an object')
  const args = value as Record<string, unknown>
  for (const key of schema.required || []) if (args[key] === undefined) throw new Error(`Missing required argument: ${key}`)
  for (const [key, value] of Object.entries(args)) {
    const property = schema.properties[key] as { type?: string; enum?: unknown[] } | undefined
    if (!property) throw new Error(`Unknown argument: ${key}`)
    if (property.type === 'string' && typeof value !== 'string') throw new Error(`${key} must be a string`)
    if (property.type === 'boolean' && typeof value !== 'boolean') throw new Error(`${key} must be a boolean`)
    if (property.type === 'integer' && !Number.isInteger(value)) throw new Error(`${key} must be an integer`)
    if (property.type === 'array' && (!Array.isArray(value) || value.some(item => typeof item !== 'string'))) throw new Error(`${key} must be a string array`)
    if (property.enum && !property.enum.includes(value)) throw new Error(`Invalid ${key}`)
  }
}

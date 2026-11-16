export function errorMessage(error: unknown): string { return error instanceof Error ? error.message : String(error) }
export function errorStatus(error: unknown): number {
  if (error && typeof error === 'object' && 'status' in error && typeof error.status === 'number') return error.status
  return 500
}

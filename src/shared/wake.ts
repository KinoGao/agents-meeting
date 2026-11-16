import type { Agent, WakeSettings } from './types.js'

export function wakeDefaults(platform: string): Pick<WakeSettings, 'command' | 'every'> {
  const ask = 'read the file {file} and follow its instructions'
  if (platform === 'claude_code') return { command: `claude -p "${ask}" --allowedTools "Read,mcp__agentmeeting"`, every: 30 }
  if (platform === 'codex') return { command: `codex exec "${ask}"`, every: 30 }
  if (platform === 'cursor') return { command: `cursor-agent -p "${ask}"`, every: 30 }
  return { command: '', every: 30 }
}
export function agentWake(agent: Pick<Agent, 'platform' | 'wake'>): WakeSettings {
  const defaults = wakeDefaults(agent.platform || 'other')
  const wake = agent.wake || {}
  return {
    enabled: wake.enabled === undefined ? Boolean(defaults.command) : Boolean(wake.enabled),
    command: wake.command === undefined ? defaults.command : String(wake.command),
    cwd: String(wake.cwd || ''),
    every: Math.min(600, Math.max(5, Number(wake.every) || defaults.every)),
  }
}

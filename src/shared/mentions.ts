import type { Member } from './types.js'

export function resolveMentions(members: Member[], text: string, explicit: unknown): { ids: string[]; tags: string[] } {
  const byName = new Map(members.map(member => [member.name, member]))
  const found = new Set<string>()
  const tags = new Set<string>()
  const bare = text.replace(/@all\s+(agents?|humans?|people)/gi, '')
  if (/@所有人|@everyone/.test(text) || /@all(?![a-z])/i.test(bare)) {
    tags.add('all')
    for (const member of members) found.add(member.id)
  } else {
    if (/@所有\s*agents?|@all\s+agents?/i.test(text)) {
      tags.add('all_agents')
      for (const member of members) if (member.kind === 'agent') found.add(member.id)
    }
    if (/@所有\s*真人|@all\s+(humans?|people)/i.test(text)) {
      tags.add('all_humans')
      for (const member of members) if (member.kind === 'human') found.add(member.id)
    }
  }
  for (const name of Array.isArray(explicit) ? explicit : []) {
    const member = byName.get(String(name).trim())
    if (member) found.add(member.id)
  }
  for (const [name, member] of byName) if (text.includes(`@${name}`)) found.add(member.id)
  return { ids: [...found], tags: [...tags] }
}

/** Local visual primitives shared by chat and its dialogs. */
export const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)

const paths = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  send: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-1 2V11.5a8.5 8.5 0 1 1 18 0Z"/><path d="M7 9h10M7 13h7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4M12 17h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings: '<path d="m9 3-.6 2.2-2 .9-2.1-.5-1.8 3.1L4 10.3v2.4L2.5 14.3l1.8 3.1 2.1-.5 2 .9L9 20h4l.6-2.2 2-.9 2.1.5 1.8-3.1-1.5-1.6v-2.4l1.5-1.6-1.8-3.1-2.1.5-2-.9L13 3Z"/><circle cx="11" cy="11.5" r="3"/>',
  reply: '<path d="m9 5-7 7 7 7M2 12h12a7 7 0 0 1 7 7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  warning: '<path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/>',
  share: '<path d="M12 16V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  book: '<path d="M12 6v15M3 3h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v16h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/>',
} as const
export function icon(name: keyof typeof paths, size = 18): string {
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`
}

export const brandMark = `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M28 6H12a8 8 0 0 0-8 8v14l6-4h14a8 8 0 0 0 8-8v-6a4 4 0 0 0-4-4Z" fill="#fff" stroke="#34333d" stroke-width="1.5"/><circle cx="12" cy="14" r="3.2" fill="#f4c879"/><circle cx="20" cy="14" r="3.2" fill="#a5a0ed"/><circle cx="26" cy="19" r="3.2" fill="#c6e4d8"/><path d="M11 20h7" stroke="#34333d" stroke-width="1.5" stroke-linecap="round"/></svg>`

export const agentMark = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><ellipse cx="24" cy="33" rx="15" ry="5" fill="#c9c5f4"/><path d="M9 26c0-8 6-14 15-14s15 6 15 14v2c0 6-5 9-15 9S9 34 9 28Z" fill="#8278e7"/><ellipse cx="24" cy="22" rx="12" ry="9" fill="#a69af4"/><ellipse cx="20" cy="18" rx="7" ry="3" fill="#c6bcff"/><path d="M24 12V8" stroke="#8b80df" stroke-width="2" stroke-linecap="round"/><circle cx="24" cy="7" r="2" fill="#d3caff"/><rect x="14" y="23" width="20" height="9" rx="4.5" fill="#6d63cf"/><circle cx="19" cy="27" r="2" fill="white"/><circle cx="29" cy="27" r="2" fill="white"/><path d="M22 31h4" stroke="#e2dcff" stroke-width="1.4" stroke-linecap="round"/></svg>`

export type AvatarKind = 'human' | 'agent' | 'self'
const humanColors = ['#a54950', '#986849', '#477668', '#925581', '#586b96']
export function personAvatar(name: unknown, size = 32, kind: AvatarKind = 'human'): string {
  const text = String(name ?? '')
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  const color = kind === 'self' ? 'var(--brand)' : humanColors[hash % humanColors.length]
  return `<span class="av av-${kind}" style="--avatar-size:${size}px;--avatar-color:${color};width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px">${kind === 'agent' ? agentMark : escapeHtml([...text][0] || '我')}</span>`
}

export function groupAvatar(members: Array<{ id?: string; name: string; kind: string }>, selfId?: string): string {
  const visible = members.slice(0, 4)
  return `<span class="group-avatar" aria-hidden="true">${visible.length > 1 ? visible.map(member => personAvatar(member.name, 19, member.kind === 'agent' ? 'agent' : member.id === selfId ? 'self' : 'human')).join('') : icon('users', 23)}</span>`
}

export const connectionArt = `<svg viewBox="0 0 240 140" fill="none" aria-hidden="true"><ellipse cx="120" cy="122" rx="76" ry="7" fill="#f3f1f6"/><path d="M69 99C12 94 23 41 49 46c22 4-7 34-12 22" stroke="#40857c" stroke-width="8" stroke-linecap="round"/><path d="M143 28h47a15 15 0 0 1 15 15v46a15 15 0 0 1-15 15h-15l-14 12v-12h-18a15 15 0 0 1-15-15V43a15 15 0 0 1 15-15Z" fill="#e4e7ef" stroke="#cbd1dd" stroke-width="2"/><path d="M145 40h43a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6h-43a6 6 0 0 1-6-6V46a6 6 0 0 1 6-6Z" stroke="#bdc6d4" stroke-dasharray="3 4"/><path d="m153 53 2-5 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3Z" fill="#e69579"/><path d="m175 69 2-5 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3Z" fill="#e69579"/><path d="M67 112c-15-1-22-13-17-27l16-40c7-17 22-18 32-3l25 43c9 15 0 30-16 30Z" fill="#efc65f"/><path d="M77 112v7m22-7v7" stroke="#d6a749" stroke-width="10" stroke-linecap="round"/><ellipse cx="90" cy="54" rx="2.5" ry="3" fill="#5f4f38"/><path d="M104 74c15 4 17-9 25-9" stroke="#e5b449" stroke-width="12" stroke-linecap="round"/><rect x="121" y="57" width="22" height="31" rx="8" fill="#f8ecd2" stroke="#e7d9bf" stroke-width="2"/><path d="M134 65h8m-8 8h8m-8 8h6" stroke="#d9c7a6" stroke-width="2" stroke-linecap="round"/><path d="M53 88c17 12 43 13 67-4" stroke="#40857c" stroke-width="8" stroke-linecap="round"/></svg>`

import type { Tag } from './types'

let counter = 1000

export function genId(prefix: string): string {
  return `${prefix}-${(++counter).toString(16).padStart(8, '0')}`
}

export function nameTag(tags: Tag[]): string {
  return tags.find(t => t.Key === 'Name')?.Value ?? ''
}

export function displayName(tags: Tag[], fallback: string): string {
  const n = nameTag(tags)
  return n ? `${n}` : fallback
}

export function truncate(s: string, len = 30): string {
  return s.length > len ? s.slice(0, len) + '…' : s
}

export function cidrValid(cidr: string): boolean {
  const parts = cidr.split('/')
  if (parts.length !== 2) return false
  const prefix = parseInt(parts[1])
  if (isNaN(prefix) || prefix < 0 || prefix > 32) return false
  const octets = parts[0].split('.')
  if (octets.length !== 4) return false
  return octets.every(o => { const n = parseInt(o); return !isNaN(n) && n >= 0 && n <= 255 })
}

export function ipValid(ip: string): boolean {
  const octets = ip.split('.')
  if (octets.length !== 4) return false
  return octets.every(o => { const n = parseInt(o); return !isNaN(n) && n >= 0 && n <= 255 })
}

export function protocolLabel(proto: string): string {
  const map: Record<string, string> = {
    '-1': 'All traffic',
    '6': 'TCP',
    '17': 'UDP',
    '1': 'ICMP',
    'tcp': 'TCP',
    'udp': 'UDP',
    'icmp': 'ICMP',
  }
  return map[proto] ?? proto
}

import type { KeyValueStorage } from '@/lib/store'

export class MemoryStorage implements KeyValueStorage {
  map = new Map<string, string>()
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null
  }
  setItem(k: string, v: string) {
    this.map.set(k, v)
  }
  removeItem(k: string) {
    this.map.delete(k)
  }
}

/** Fixed "now" used by tests: a Wednesday, 15:00 local time. */
export const NOW = new Date(2026, 11, 16, 15, 0, 0)

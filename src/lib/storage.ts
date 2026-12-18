import type { GameSnapshot } from '../types'

const KEY = 'xmas-tree-decorate-v1'

export function saveSnapshot(snapshot: GameSnapshot): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot))
  } catch {
    // quota or private mode
  }
}

export function loadSnapshot(): GameSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return JSON.parse(raw) as GameSnapshot
  } catch {
    return null
  }
}

export function clearSnapshot(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

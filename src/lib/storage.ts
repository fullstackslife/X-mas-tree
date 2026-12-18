import { migrateLegacyLightPoints } from './lightStrand'
import type { GameSnapshot, PlacedItem } from '../types'

const KEY = 'xmas-tree-decorate-v1'

function migrateItem(item: PlacedItem): PlacedItem {
  if (item.kind !== 'lights') return item
  const points = migrateLegacyLightPoints(item.points)
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length
  return {
    ...item,
    points,
    x: cx,
    y: cy,
    lightStyle: item.lightStyle,
    lightMode: item.lightMode ?? 'on',
  }
}

export function migrateSnapshot(snapshot: GameSnapshot): GameSnapshot {
  return {
    ...snapshot,
    items: snapshot.items.map(migrateItem),
  }
}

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
    const parsed = JSON.parse(raw) as GameSnapshot
    return migrateSnapshot(parsed)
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

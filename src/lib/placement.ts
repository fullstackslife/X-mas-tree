import type { DecorationKind, TreeId } from '../types'
import { getTree } from '../data/trees'

function isNarrowTree(treeId?: TreeId): boolean {
  return treeId === 'pencil-pine' || treeId === 'charlie-brown'
}

/** CSS width fraction of the tree stage for each decoration kind. */
export function baseWidthFraction(kind: DecorationKind, treeId?: TreeId): number {
  const narrow = isNarrowTree(treeId)
  switch (kind) {
    case 'garland':
      return narrow ? 0.42 : 0.62
    case 'topper':
      return narrow ? 0.16 : 0.2
    case 'elf':
      return 0.16
    case 'present':
      return 0.13
    case 'lights':
      return narrow ? 0.38 : 0.62
    default:
      return narrow ? 0.1 : 0.12
  }
}

/** Max scale so items stay tree-sized (scale buttons still work within range). */
export function maxScaleForKind(kind: DecorationKind): number {
  switch (kind) {
    case 'garland':
      return 1.1
    case 'topper':
      return 1.0
    case 'elf':
      return 1.05
    case 'present':
      return 1.1
    case 'lights':
      return 1
    default:
      return 1.05
  }
}

export function minScaleForKind(kind: DecorationKind): number {
  return kind === 'lights' ? 1 : 0.28
}

export function clampScale(kind: DecorationKind, scale: number): number {
  return Math.min(maxScaleForKind(kind), Math.max(minScaleForKind(kind), scale))
}

/**
 * Approximate half-extents in stage-normalized coords (0–1).
 * Stage is taller than wide; convert width-based CSS size into y units with a
 * typical stage aspect (~0.72 width/height).
 */
export function itemHalfExtents(
  kind: DecorationKind,
  scale: number,
  treeId?: TreeId,
  stageAspect = 0.72,
): { hx: number; hy: number } {
  if (kind === 'lights') {
    const w = baseWidthFraction('lights', treeId)
    return { hx: w / 2, hy: 0.3 }
  }
  const w = baseWidthFraction(kind, treeId) * clampScale(kind, scale)
  const hx = w / 2
  // Most sprites are roughly square; elves are a bit taller.
  const aspect = kind === 'elf' ? 1.15 : kind === 'garland' ? 0.45 : 1
  const hy = (w * aspect) / 2 / stageAspect
  return { hx, hy }
}

/** Tree silhouette as a tapering triangle (plus trunk pad). */
export function treeHalfWidthAt(y: number, treeId: TreeId): number {
  const tree = getTree(treeId)
  const topY = 0.1
  const baseY = 0.8
  const narrow = treeId === 'pencil-pine' || treeId === 'charlie-brown'
  const halfBase = narrow ? 0.16 : 0.34
  const tip = 0.035
  const pad = tree.hitPad ?? 0.08

  if (y <= topY) return tip + pad * 0.35
  if (y >= baseY) return halfBase + pad * 0.5

  const t = (y - topY) / (baseY - topY)
  // Slight ease so mid-tree is fuller than a pure triangle.
  const eased = Math.pow(t, 0.85)
  return tip + eased * (halfBase - tip) + pad * (0.35 + eased * 0.35)
}

export function isNearTree(
  x: number,
  y: number,
  kind: DecorationKind,
  treeId: TreeId,
): boolean {
  if (kind === 'elf') {
    return x >= 0.04 && x <= 0.96 && y >= 0.06 && y <= 0.94
  }
  if (kind === 'present') {
    return y >= 0.72 && y <= 0.95 && x >= 0.12 && x <= 0.88
  }
  if (kind === 'topper') {
    return Math.abs(x - 0.5) <= 0.12 && y >= 0.04 && y <= 0.2
  }
  if (kind === 'lights') {
    return true
  }

  // Ornaments + garlands must sit on the foliage silhouette.
  if (y < 0.08 || y > 0.86) return false
  const half = treeHalfWidthAt(y, treeId)
  return Math.abs(x - 0.5) <= half
}

export function clampToStage(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId?: TreeId,
): { x: number; y: number } {
  const { hx, hy } = itemHalfExtents(kind, scale, treeId)
  // Keep a small margin so drop-shadows / selection rings aren't clipped.
  const margin = 0.02
  return {
    x: Math.min(1 - hx - margin, Math.max(hx + margin, x)),
    y: Math.min(1 - hy - margin, Math.max(hy + margin, y)),
  }
}

export function clampOntoTree(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId: TreeId,
): { x: number; y: number } {
  let nx = x
  let ny = y

  if (kind === 'topper') {
    return clampToStage(0.5, 0.11, kind, scale, treeId)
  }
  if (kind === 'lights') {
    return { x: 0.5, y: 0.48 }
  }
  if (kind === 'present') {
    ny = Math.max(0.78, Math.min(0.9, ny))
    nx = Math.min(0.86, Math.max(0.14, nx))
    return clampToStage(nx, ny, kind, scale, treeId)
  }
  if (kind === 'elf') {
    return clampToStage(nx, ny, kind, scale, treeId)
  }

  // Ornaments / garlands: keep the sprite mostly inside the foliage.
  ny = Math.max(0.14, Math.min(0.8, ny))
  const half = treeHalfWidthAt(ny, treeId)
  const { hx } = itemHalfExtents(kind, scale, treeId)
  // Pull centers inward by ~full half-width so large ornaments don't hang off foliage.
  const inset = kind === 'garland' ? hx * 0.35 : hx
  const maxOffset = Math.max(0.008, half - inset)
  nx = 0.5 + Math.min(maxOffset, Math.max(-maxOffset, nx - 0.5))
  return clampToStage(nx, ny, kind, scale, treeId)
}

export function fitItemTransform(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId: TreeId,
): { x: number; y: number; scale: number } {
  let nextScale = clampScale(kind, scale)
  // Slim trees need smaller ornaments so they don't dwarf the silhouette.
  if (isNarrowTree(treeId) && (kind === 'ornament' || kind === 'garland' || kind === 'topper')) {
    nextScale = Math.min(nextScale, kind === 'ornament' ? 0.85 : 0.9)
  }
  const pos = clampOntoTree(x, y, kind, nextScale, treeId)
  return { ...pos, scale: nextScale }
}

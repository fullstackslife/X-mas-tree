import type { DecorationKind, TreeId } from '../types'
import { getTree } from '../data/trees'

function isNarrowTree(treeId?: TreeId): boolean {
  return treeId === 'pencil-pine' || treeId === 'charlie-brown'
}

function isFloorKind(kind: DecorationKind): boolean {
  return kind === 'present' || kind === 'elf'
}

/** CSS width fraction of the tree stage for each decoration kind. */
export function baseWidthFraction(kind: DecorationKind, treeId?: TreeId): number {
  const narrow = isNarrowTree(treeId)
  switch (kind) {
    case 'garland':
      // Cap to tree width, not full stage — was ~62% and covered the fireplace.
      return narrow ? 0.28 : 0.42
    case 'topper':
      return narrow ? 0.16 : 0.2
    case 'elf':
      return 0.16
    case 'present':
      return 0.12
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
      return 1.05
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
  const aspect = kind === 'elf' ? 1.15 : kind === 'garland' ? 0.4 : 1
  const hy = (w * aspect) / 2 / stageAspect
  return { hx, hy }
}

/** Foliage half-width used for soft snapping (tighter). */
export function treeHalfWidthAt(y: number, treeId: TreeId): number {
  const tree = getTree(treeId)
  const topY = 0.08
  const baseY = 0.82
  const narrow = isNarrowTree(treeId)
  const halfBase = narrow ? 0.18 : 0.38
  const tip = 0.04
  const pad = tree.hitPad ?? 0.1

  if (y <= topY) return tip + pad * 0.5
  if (y >= baseY) return halfBase + pad * 0.75

  const t = (y - topY) / (baseY - topY)
  const eased = Math.pow(t, 0.85)
  return tip + eased * (halfBase - tip) + pad * (0.45 + eased * 0.4)
}

/** Generous drop target — slightly wider than the visible silhouette. */
export function dropHalfWidthAt(y: number, treeId: TreeId): number {
  return treeHalfWidthAt(y, treeId) + (isNarrowTree(treeId) ? 0.08 : 0.1)
}

/** Floor / rug zone under and in front of the stand. */
export function isUnderTreeFloor(x: number, y: number): boolean {
  return y >= 0.62 && y <= 0.99 && x >= 0.06 && x <= 0.94
}

export function isNearTree(
  x: number,
  y: number,
  kind: DecorationKind,
  treeId: TreeId,
): boolean {
  if (kind === 'elf') {
    return x >= 0.02 && x <= 0.98 && y >= 0.04 && y <= 0.99
  }
  if (kind === 'present') {
    return isUnderTreeFloor(x, y)
  }
  if (kind === 'topper') {
    return y >= 0.02 && y <= 0.28 && Math.abs(x - 0.5) <= 0.28
  }
  if (kind === 'lights') {
    return canPlaceLightPoint(x, y, treeId)
  }

  // Ornaments + garlands — include lower branches; floor strip for low ornaments.
  if (y < 0.05 || y > 0.92) return false
  const half = dropHalfWidthAt(y, treeId)
  return Math.abs(x - 0.5) <= half
}

/** Generous envelope for stringing lights — edges and wrap-arounds allowed. */
export function canPlaceLightPoint(x: number, y: number, treeId: TreeId): boolean {
  if (y < 0.04 || y > 0.9) return false
  const half = dropHalfWidthAt(y, treeId) + 0.06
  return Math.abs(x - 0.5) <= half
}

/** Keep the item fully visible on the stage (used while dragging). */
export function clampToStage(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId?: TreeId,
): { x: number; y: number } {
  const { hx, hy } = itemHalfExtents(kind, scale, treeId)

  if (isFloorKind(kind)) {
    // Floor items may sit on the rug: center up to ~0.96, bottom edge ~0.99.
    const minY = hy * 0.4
    const maxY = Math.min(0.96, 0.99 - hy * 0.35)
    const minX = Math.max(hx * 0.5, 0.04)
    const maxX = Math.min(1 - hx * 0.5, 0.96)
    return {
      x: Math.min(maxX, Math.max(minX, x)),
      y: Math.min(maxY, Math.max(minY, y)),
    }
  }

  const margin = 0.01
  return {
    x: Math.min(1 - hx - margin, Math.max(hx + margin, x)),
    y: Math.min(1 - hy - margin, Math.max(hy + margin, y)),
  }
}

/**
 * Soft settle after a successful drop — nudges onto the tree/floor without
 * yanking the item to the center.
 */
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
    // Soft tip snap — keep near the crown but honor drop x a little.
    nx = 0.5 + (nx - 0.5) * 0.15
    ny = Math.min(0.14, Math.max(0.06, ny))
    return clampToStage(nx, ny, kind, scale, treeId)
  }
  if (kind === 'lights') {
    return { x: 0.5, y: 0.48 }
  }
  if (kind === 'present') {
    ny = Math.max(0.68, Math.min(0.96, ny))
    nx = Math.min(0.92, Math.max(0.08, nx))
    return clampToStage(nx, ny, kind, scale, treeId)
  }
  if (kind === 'elf') {
    return clampToStage(nx, ny, kind, scale, treeId)
  }

  // Ornaments / garlands: foliage settle — do NOT apply floor y=0.86 to floor kinds.
  ny = Math.max(0.1, Math.min(0.88, ny))
  const half = treeHalfWidthAt(ny, treeId)
  const { hx } = itemHalfExtents(kind, scale, treeId)
  const grace = kind === 'garland' ? hx * 0.2 : hx * 0.35
  const maxOffset = Math.max(0.04, half + grace)
  const offset = nx - 0.5
  if (Math.abs(offset) > maxOffset) {
    nx = 0.5 + Math.sign(offset) * maxOffset
  }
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
  if (isNarrowTree(treeId) && (kind === 'ornament' || kind === 'garland' || kind === 'topper')) {
    nextScale = Math.min(nextScale, kind === 'ornament' ? 0.85 : 0.9)
  }
  if (kind === 'garland') {
    nextScale = Math.min(nextScale, 0.85)
  }
  const pos = clampOntoTree(x, y, kind, nextScale, treeId)
  return { ...pos, scale: nextScale }
}

/** Live drag: stay on-stage only — no silhouette yanking mid-gesture. */
export function dragClamp(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId: TreeId,
): { x: number; y: number } {
  return clampToStage(x, y, kind, scale, treeId)
}

/** Next free present slot along the rug so clicks don't stack. */
export function nextPresentSlot(
  existing: Array<{ x: number; y: number; kind: string }>,
): { x: number; y: number } {
  const presents = existing.filter((i) => i.kind === 'present')
  const baseY = 0.88
  const slots = [0.28, 0.4, 0.52, 0.64, 0.76, 0.34, 0.58, 0.7]
  for (const x of slots) {
    const taken = presents.some((p) => Math.hypot(p.x - x, p.y - baseY) < 0.06)
    if (!taken) return { x, y: baseY }
  }
  return { x: 0.3 + Math.random() * 0.4, y: 0.86 + Math.random() * 0.06 }
}

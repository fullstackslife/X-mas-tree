import type { DecorationKind, TreeId } from '../types'

function isNarrowTree(treeId?: TreeId): boolean {
  return treeId === 'pencil-pine' || treeId === 'charlie-brown'
}

/** CSS width fraction of the tree stage for each decoration kind. */
export function baseWidthFraction(kind: DecorationKind, treeId?: TreeId): number {
  const narrow = isNarrowTree(treeId)
  switch (kind) {
    case 'garland':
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
  rotationDeg = 0,
): { hx: number; hy: number } {
  if (kind === 'lights') {
    const w = baseWidthFraction('lights', treeId)
    return { hx: w / 2, hy: 0.3 }
  }
  const w = baseWidthFraction(kind, treeId) * clampScale(kind, scale)
  const aspect = kind === 'elf' ? 1.15 : kind === 'garland' ? 0.4 : 1
  const h = (w * aspect) / stageAspect
  // Axis-aligned bounding box after rotation.
  const rad = (rotationDeg * Math.PI) / 180
  const c = Math.abs(Math.cos(rad))
  const s = Math.abs(Math.sin(rad))
  const hx = (w * c + h * s) / 2
  const hy = (w * s + h * c) / 2
  return { hx, hy }
}

/** ~8px padding at a typical ~800px stage width. */
const STAGE_PAD = 0.01

/** Foliage zone: ornaments + garland (generous box, no taper rejection). */
export function inFoliageZone(x: number, y: number): boolean {
  return x >= 0.08 && x <= 0.92 && y >= 0.08 && y <= 0.86
}

/** Floor / under-tree zone: presents (and preferred elf staging). */
export function inFloorZone(x: number, y: number): boolean {
  return x >= 0.02 && x <= 0.98 && y >= 0.62 && y <= 0.98
}

/** Full stage staging zone. */
export function inStageZone(x: number, y: number): boolean {
  return x >= 0.02 && x <= 0.98 && y >= 0.02 && y <= 0.98
}

/** @deprecated use inFloorZone — kept for call sites / tests */
export function isUnderTreeFloor(x: number, y: number): boolean {
  return inFloorZone(x, y)
}

/**
 * Drop validation by kind — pointer stage coords only.
 * No collision with other items. Presents never check foliage.
 */
export function canPlaceAt(
  x: number,
  y: number,
  kind: DecorationKind,
  _treeId?: TreeId,
): boolean {
  switch (kind) {
    case 'present':
      return inFloorZone(x, y)
    case 'elf':
      return inStageZone(x, y)
    case 'topper':
      // Accept near crown; snap applied on drop.
      return y >= 0.02 && y <= 0.28 && Math.abs(x - 0.5) <= 0.35
    case 'lights':
      return inFoliageZone(x, y) || (y >= 0.08 && y <= 0.9 && Math.abs(x - 0.5) <= 0.45)
    case 'ornament':
    case 'garland':
      return inFoliageZone(x, y)
    default:
      return inStageZone(x, y)
  }
}

/** Alias used by the store / App. */
export function isNearTree(
  x: number,
  y: number,
  kind: DecorationKind,
  treeId: TreeId,
): boolean {
  return canPlaceAt(x, y, kind, treeId)
}

/** Generous envelope for stringing lights. */
export function canPlaceLightPoint(x: number, y: number, _treeId: TreeId): boolean {
  return y >= 0.06 && y <= 0.9 && Math.abs(x - 0.5) <= 0.48
}

/**
 * Keep the full item visible on the stage (drop / scale).
 * Accounts for half width, half height, rotation, and ~8px pad.
 */
export function clampToStage(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId?: TreeId,
  rotationDeg = 0,
): { x: number; y: number } {
  const { hx, hy } = itemHalfExtents(kind, scale, treeId, 0.72, rotationDeg)
  const pad = STAGE_PAD
  return {
    x: Math.min(1 - hx - pad, Math.max(hx + pad, x)),
    y: Math.min(1 - hy - pad, Math.max(hy + pad, y)),
  }
}

/**
 * Live drag: follow the pointer inside the stage (0–1). No silhouette math.
 */
export function dragClamp(
  x: number,
  y: number,
  _kind?: DecorationKind,
  _scale?: number,
  _treeId?: TreeId,
): { x: number; y: number } {
  return {
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y)),
  }
}

/**
 * Drop settle: toppers snap to tip; lights center; everything else is stage-edge only.
 * No pull toward the trunk / foliage silhouette.
 */
export function clampOntoTree(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId: TreeId,
  rotationDeg = 0,
): { x: number; y: number } {
  if (kind === 'topper') {
    return clampToStage(0.5, 0.11, kind, scale, treeId, rotationDeg)
  }
  if (kind === 'lights') {
    return { x: 0.5, y: 0.48 }
  }
  return clampToStage(x, y, kind, scale, treeId, rotationDeg)
}

/**
 * Scale clamp + optional stage edge clamp. Does NOT move items toward the tree center.
 * Prefer this only on drop / scale when clipping would occur.
 */
export function fitItemTransform(
  x: number,
  y: number,
  kind: DecorationKind,
  scale: number,
  treeId: TreeId,
  rotationDeg = 0,
): { x: number; y: number; scale: number } {
  const nextScale = clampScale(kind, scale)
  const pos = clampOntoTree(x, y, kind, nextScale, treeId, rotationDeg)
  return { ...pos, scale: nextScale }
}

/** Kept for light zigzag helpers — soft half-width estimate, not used for drop rejection. */
export function treeHalfWidthAt(y: number, treeId: TreeId): number {
  const narrow = isNarrowTree(treeId)
  const halfBase = narrow ? 0.22 : 0.4
  const tip = 0.05
  const topY = 0.08
  const baseY = 0.82
  if (y <= topY) return tip
  if (y >= baseY) return halfBase
  const t = (y - topY) / (baseY - topY)
  return tip + Math.pow(t, 0.85) * (halfBase - tip)
}

export function dropHalfWidthAt(y: number, treeId: TreeId): number {
  return treeHalfWidthAt(y, treeId) + 0.08
}

/** Next free-ish present slot along the rug (click-to-place helper). Overlaps allowed. */
export function nextPresentSlot(
  existing: Array<{ x: number; y: number; kind: string }>,
): { x: number; y: number } {
  const presents = existing.filter((i) => i.kind === 'present')
  const baseY = 0.88
  const slots = [0.15, 0.35, 0.5, 0.65, 0.85, 0.25, 0.45, 0.75]
  for (const x of slots) {
    const taken = presents.some((p) => Math.hypot(p.x - x, p.y - baseY) < 0.05)
    if (!taken) return { x, y: baseY }
  }
  return { x: 0.2 + Math.random() * 0.6, y: 0.86 + Math.random() * 0.08 }
}

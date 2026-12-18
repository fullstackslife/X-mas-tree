import { DECORATIONS } from '../data/decorations'
import type { LightStyle, PlacedItem, TreeId } from '../types'
import { getTree } from '../data/trees'
import { clampScale, clampToStage, treeHalfWidthAt } from './placement'

function uid() {
  return `item-${Math.random().toString(36).slice(2, 10)}`
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function pointInTree(treeId: TreeId, i: number, total: number) {
  const t = (i + 1) / (total + 1)
  const y = 0.18 + t * 0.55
  const half = treeHalfWidthAt(y, treeId)
  const spread = Math.max(0.06, half * 0.85)
  const x = 0.5 + (Math.random() - 0.5) * 2 * spread
  return { x: Math.min(0.9, Math.max(0.1, x)), y }
}

function randomLightPoints(treeId: TreeId, count: number) {
  const narrow = treeId === 'pencil-pine' || treeId === 'charlie-brown'
  const points: { x: number; y: number }[] = []
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1)
    const y = 0.16 + t * (narrow ? 0.58 : 0.56)
    const half = treeHalfWidthAt(y, treeId) * (narrow ? 0.55 : 0.78)
    const side = i % 2 === 0 ? -1 : 1
    const x = 0.5 + side * half * (0.65 + Math.random() * 0.3)
    points.push({ x, y })
  }
  return points
}

function makeLightStrand(treeId: TreeId, decorationId: string, style: LightStyle): PlacedItem {
  const count = 4 + Math.floor(Math.random() * 3)
  const points = randomLightPoints(treeId, count)
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length
  return {
    id: uid(),
    decorationId,
    kind: 'lights',
    x: cx,
    y: cy,
    scale: 1,
    rotation: 0,
    flipX: false,
    points,
    lightStyle: style,
    lightMode: style === 'twinkle' ? 'twinkle' : 'on',
  }
}

function placeKind(
  kind: PlacedItem['kind'],
  x: number,
  y: number,
  scale: number,
  treeId: TreeId,
  rotation = 0,
) {
  const s = clampScale(kind, scale)
  if (kind === 'topper') return { x: 0.5, y: 0.11, scale: s }
  if (kind === 'lights') return { x: 0.5, y: 0.48, scale: 1 }
  const pos = clampToStage(x, y, kind, s, treeId, rotation)
  return { ...pos, scale: s }
}

export function buildRandomDecorate(treeId: TreeId, surprise = false): PlacedItem[] {
  const tree = getTree(treeId)
  const ornaments = DECORATIONS.filter((d) => d.kind === 'ornament')
  const lights = DECORATIONS.filter((d) => d.kind === 'lights')
  const garlands = DECORATIONS.filter((d) => d.kind === 'garland')
  const toppers = DECORATIONS.filter((d) => d.kind === 'topper')
  const presents = DECORATIONS.filter((d) => d.kind === 'present')
  const elves = DECORATIONS.filter((d) => d.kind === 'elf')

  const items: PlacedItem[] = []
  const maxOrn =
    tree.maxOrnaments ?? (surprise ? 10 + Math.floor(Math.random() * 8) : 6 + Math.floor(Math.random() * 5))

  for (let i = 0; i < maxOrn; i++) {
    const d = pick(ornaments)
    const p = pointInTree(treeId, i, maxOrn)
    const fitted = placeKind(
      'ornament',
      p.x,
      p.y,
      d.defaultScale * (0.85 + Math.random() * 0.25),
      treeId,
    )
    items.push({
      id: uid(),
      decorationId: d.id,
      kind: 'ornament',
      x: fitted.x,
      y: fitted.y,
      scale: fitted.scale,
      rotation: (Math.random() - 0.5) * 24,
      flipX: Math.random() > 0.85,
      sparkleUntil: Date.now() + 600,
    })
  }

  if (lights.length > 0) {
    const strandCount =
      treeId === 'charlie-brown' ? 1 : surprise ? 2 + Math.floor(Math.random() * 2) : 2
    for (let s = 0; s < strandCount; s++) {
      const light = pick(lights)
      items.push(makeLightStrand(treeId, light.id, light.lightStyle ?? 'warm-white'))
    }
  }

  if (treeId !== 'charlie-brown') {
    if (surprise || Math.random() > 0.35) {
      const g = pick(garlands)
      const gFit = placeKind('garland', 0.5, 0.42 + Math.random() * 0.2, g.defaultScale, treeId)
      items.push({
        id: uid(),
        decorationId: g.id,
        kind: 'garland',
        x: gFit.x,
        y: gFit.y,
        scale: gFit.scale,
        rotation: (Math.random() - 0.5) * 10,
        flipX: false,
      })
    }

    const topper = pick(toppers)
    const tFit = placeKind('topper', 0.5, 0.11, topper.defaultScale, treeId)
    items.push({
      id: uid(),
      decorationId: topper.id,
      kind: 'topper',
      x: tFit.x,
      y: tFit.y,
      scale: tFit.scale,
      rotation: 0,
      flipX: false,
    })
  }

  // 3–5 presents in the floor / under-tree zone (not a single y=0.84 line).
  const presentCount = surprise
    ? 3 + Math.floor(Math.random() * 3)
    : 3 + Math.floor(Math.random() * 3)
  const presentXs = [0.15, 0.35, 0.5, 0.65, 0.85]
  for (let i = 0; i < presentCount; i++) {
    const p = pick(presents)
    const x = presentXs[i % presentXs.length] + (Math.random() - 0.5) * 0.06
    const y = 0.72 + Math.random() * 0.2
    const pFit = placeKind(
      'present',
      x,
      y,
      p.defaultScale * (0.85 + Math.random() * 0.2),
      treeId,
    )
    items.push({
      id: uid(),
      decorationId: p.id,
      kind: 'present',
      x: pFit.x,
      y: pFit.y,
      scale: pFit.scale,
      rotation: (Math.random() - 0.5) * 8,
      flipX: Math.random() > 0.5,
    })
  }

  if (elves.length > 0 && (surprise || Math.random() > 0.4)) {
    const elf = pick(elves)
    const elfSpots = [
      { x: 0.12, y: 0.78 },
      { x: 0.88, y: 0.8 },
      { x: 0.2, y: 0.7 },
      { x: 0.8, y: 0.72 },
    ]
    const spot = pick(elfSpots)
    const eFit = placeKind('elf', spot.x, spot.y, elf.defaultScale, treeId)
    items.push({
      id: uid(),
      decorationId: elf.id,
      kind: 'elf',
      x: eFit.x,
      y: eFit.y,
      scale: eFit.scale,
      rotation: (Math.random() - 0.5) * 12,
      flipX: Math.random() > 0.5,
      sparkleUntil: Date.now() + 700,
    })
  }

  return items
}

export function computeCharlieLean(items: PlacedItem[]): number {
  const hasOrnament = items.some((i) => i.kind === 'ornament')
  return hasOrnament ? 12 : 0
}

import { DECORATIONS } from '../data/decorations'
import type { LightStyle, PlacedItem, TreeId } from '../types'
import { getTree } from '../data/trees'
import { fitItemTransform, treeHalfWidthAt } from './placement'

function uid() {
  return `item-${Math.random().toString(36).slice(2, 10)}`
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function pointInTree(treeId: TreeId, i: number, total: number) {
  const t = (i + 1) / (total + 1)
  const y = 0.18 + t * 0.58
  const half = treeHalfWidthAt(y, treeId)
  const spread = Math.max(0.04, half * 0.7)
  const x = 0.5 + (Math.random() - 0.5) * 2 * spread
  return { x, y }
}

function randomLightPoints(treeId: TreeId, count: number) {
  const narrow = treeId === 'pencil-pine' || treeId === 'charlie-brown'
  const points: { x: number; y: number }[] = []
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1)
    const y = 0.16 + t * (narrow ? 0.58 : 0.56)
    const half = treeHalfWidthAt(y, treeId) * (narrow ? 0.55 : 0.78)
    // Zigzag: alternate sides, with a little jitter.
    const side = i % 2 === 0 ? -1 : 1
    const x = 0.5 + side * half * (0.65 + Math.random() * 0.3)
    points.push({ x, y })
  }
  return points
}

function makeLightStrand(treeId: TreeId, decorationId: string, style: LightStyle): PlacedItem {
  const count = 4 + Math.floor(Math.random() * 3) // 4–6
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
    const fitted = fitItemTransform(
      p.x,
      p.y,
      'ornament',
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

  // Point-to-point light strands (Charlie Brown allowed — comically heavy sags are fine).
  if (lights.length > 0) {
    const strandCount =
      treeId === 'charlie-brown'
        ? 1
        : surprise
          ? 2 + Math.floor(Math.random() * 2)
          : 2
    for (let s = 0; s < strandCount; s++) {
      const light = pick(lights)
      items.push(
        makeLightStrand(treeId, light.id, light.lightStyle ?? 'warm-white'),
      )
    }
  }

  if (treeId !== 'charlie-brown') {
    if (surprise || Math.random() > 0.35) {
      const g = pick(garlands)
      const gFit = fitItemTransform(0.5, 0.42 + Math.random() * 0.2, 'garland', g.defaultScale, treeId)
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
    const tFit = fitItemTransform(0.5, 0.11, 'topper', topper.defaultScale, treeId)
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

  const presentCount = surprise ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 3)
  for (let i = 0; i < presentCount; i++) {
    const p = pick(presents)
    const pFit = fitItemTransform(
      0.22 + Math.random() * 0.56,
      0.78 + Math.random() * 0.12,
      'present',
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
      { x: 0.16, y: 0.26 },
      { x: 0.84, y: 0.28 },
      { x: 0.24, y: 0.68 },
      { x: 0.76, y: 0.66 },
    ]
    const spot = pick(elfSpots)
    const eFit = fitItemTransform(spot.x, spot.y, 'elf', elf.defaultScale, treeId)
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

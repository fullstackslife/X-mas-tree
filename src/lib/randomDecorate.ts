import { DECORATIONS } from '../data/decorations'
import type { PlacedItem, TreeId } from '../types'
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
  // Stay inside foliage with room for ornament radius.
  const spread = Math.max(0.04, half * 0.7)
  const x = 0.5 + (Math.random() - 0.5) * 2 * spread
  return { x, y }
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

  if (treeId !== 'charlie-brown') {
    const light = pick(lights)
    const lightFit = fitItemTransform(0.5, 0.48, 'lights', 1, treeId)
    items.push({
      id: uid(),
      decorationId: light.id,
      kind: 'lights',
      x: lightFit.x,
      y: lightFit.y,
      scale: lightFit.scale,
      rotation: 0,
      flipX: false,
      lightMode: light.lightStyle === 'twinkle' ? 'twinkle' : 'on',
    })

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
      0.3 + Math.random() * 0.4,
      0.84 + Math.random() * 0.04,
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

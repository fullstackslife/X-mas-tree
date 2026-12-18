import { DECORATIONS } from '../data/decorations'
import type { PlacedItem, TreeId } from '../types'
import { getTree } from '../data/trees'

function uid() {
  return `item-${Math.random().toString(36).slice(2, 10)}`
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function pointInTree(treeId: TreeId, i: number, total: number) {
  const narrow = treeId === 'pencil-pine' || treeId === 'charlie-brown'
  const t = (i + 1) / (total + 1)
  const y = 0.18 + t * 0.62
  const spread = narrow ? 0.12 : 0.28
  const x = 0.5 + (Math.random() - 0.5) * spread * (1 - Math.abs(t - 0.5) * 0.6)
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
    items.push({
      id: uid(),
      decorationId: d.id,
      kind: 'ornament',
      x: p.x,
      y: p.y,
      scale: d.defaultScale * (0.85 + Math.random() * 0.3),
      rotation: (Math.random() - 0.5) * 24,
      flipX: Math.random() > 0.85,
      sparkleUntil: Date.now() + 600,
    })
  }

  if (treeId !== 'charlie-brown') {
    const light = pick(lights)
    items.push({
      id: uid(),
      decorationId: light.id,
      kind: 'lights',
      x: 0.5,
      y: 0.48,
      scale: 1,
      rotation: 0,
      flipX: false,
      lightMode: light.lightStyle === 'twinkle' ? 'twinkle' : 'on',
    })

    if (surprise || Math.random() > 0.35) {
      const g = pick(garlands)
      items.push({
        id: uid(),
        decorationId: g.id,
        kind: 'garland',
        x: 0.5,
        y: 0.42 + Math.random() * 0.2,
        scale: g.defaultScale,
        rotation: (Math.random() - 0.5) * 10,
        flipX: false,
      })
    }

    const topper = pick(toppers)
    items.push({
      id: uid(),
      decorationId: topper.id,
      kind: 'topper',
      x: 0.5,
      y: 0.08,
      scale: topper.defaultScale,
      rotation: 0,
      flipX: false,
    })
  }

  const presentCount = surprise ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 3)
  for (let i = 0; i < presentCount; i++) {
    const p = pick(presents)
    items.push({
      id: uid(),
      decorationId: p.id,
      kind: 'present',
      x: 0.28 + Math.random() * 0.44,
      y: 0.86 + Math.random() * 0.06,
      scale: p.defaultScale * (0.8 + Math.random() * 0.35),
      rotation: (Math.random() - 0.5) * 8,
      flipX: Math.random() > 0.5,
    })
  }

  if (elves.length > 0 && (surprise || Math.random() > 0.4)) {
    const elf = pick(elves)
    const elfSpots = [
      { x: 0.14, y: 0.24 },
      { x: 0.86, y: 0.26 },
      { x: 0.22, y: 0.7 },
      { x: 0.78, y: 0.68 },
    ]
    const spot = pick(elfSpots)
    items.push({
      id: uid(),
      decorationId: elf.id,
      kind: 'elf',
      x: spot.x,
      y: spot.y,
      scale: elf.defaultScale,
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

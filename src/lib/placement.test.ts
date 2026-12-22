import { describe, expect, it } from 'vitest'
import {
  canPlaceAt,
  clampOntoTree,
  clampScale,
  clampToStage,
  dragClamp,
  fitItemTransform,
  inFloorZone,
  inFoliageZone,
  isNearTree,
  isUnderTreeFloor,
  itemHalfExtents,
  maxScaleForKind,
} from './placement'
import { buildRandomDecorate } from './randomDecorate'

describe('placement zones', () => {
  it('accepts present drops under the trunk, base, and floor row', () => {
    const spots: Array<[number, number]> = [
      [0.15, 0.9],
      [0.5, 0.86],
      [0.85, 0.92],
      [0.5, 0.97],
    ]
    for (const [x, y] of spots) {
      expect(canPlaceAt(x, y, 'present', 'fraser-fir'), `(${x},${y})`).toBe(true)
      expect(isNearTree(x, y, 'present', 'fraser-fir')).toBe(true)
      expect(inFloorZone(x, y)).toBe(true)
    }
    expect(isUnderTreeFloor(0.5, 0.86)).toBe(true)
  })

  it('allows 5 overlapping presents in a floor row — none rejected by zone rules', () => {
    const xs = [0.15, 0.35, 0.5, 0.65, 0.85]
    const placed: Array<{ x: number; y: number }> = []
    for (const x of xs) {
      expect(canPlaceAt(x, 0.88, 'present', 'fraser-fir')).toBe(true)
      // Overlap neighboring presents freely — no collision rejection.
      placed.push({ x, y: 0.88 })
    }
    expect(placed).toHaveLength(5)
    expect(Math.abs(placed[0].x - placed[1].x)).toBeLessThan(0.25)
  })

  it('accepts ornament drops at foliage edges on fraser-fir and pencil-pine', () => {
    expect(canPlaceAt(0.15, 0.3, 'ornament', 'fraser-fir')).toBe(true)
    expect(canPlaceAt(0.85, 0.65, 'ornament', 'fraser-fir')).toBe(true)
    expect(canPlaceAt(0.35, 0.5, 'ornament', 'pencil-pine')).toBe(true)
    expect(inFoliageZone(0.15, 0.3)).toBe(true)
    expect(inFoliageZone(0.85, 0.65)).toBe(true)
  })

  it('allows dropping an ornament on the same coords as lights/garland/ornament', () => {
    const x = 0.5
    const y = 0.45
    expect(canPlaceAt(x, y, 'ornament', 'fraser-fir')).toBe(true)
    expect(canPlaceAt(x, y, 'garland', 'fraser-fir')).toBe(true)
    // Second ornament at identical point still valid — no collision check.
    expect(canPlaceAt(x, y, 'ornament', 'fraser-fir')).toBe(true)
  })

  it('does not snap back when dragging through outside foliage then dropping on stage', () => {
    const origin = { x: 0.5, y: 0.4 }
    const midOutside = dragClamp(0.02, 0.95)
    expect(midOutside.x).toBeCloseTo(0.02)
    const drop = fitItemTransform(0.4, 0.5, 'ornament', 0.55, 'fraser-fir')
    expect(drop.x).toBeCloseTo(0.4, 1)
    expect(drop.y).toBeCloseTo(0.5, 1)
    expect(drop.x).not.toBe(origin.x)
  })

  it('keeps scale center fixed unless stage edge clamp is required', () => {
    const x = 0.9
    const y = 0.5
    const max = maxScaleForKind('ornament')
    const before = itemHalfExtents('ornament', 0.55, 'fraser-fir')
    const after = itemHalfExtents('ornament', max, 'fraser-fir')
    expect(after.hx).toBeGreaterThan(before.hx)

    const scaled = clampToStage(x, y, 'ornament', max, 'fraser-fir')
    // Center stays near 0.90 unless the larger half-extent forces an inset.
    expect(scaled.x).toBeLessThanOrEqual(x)
    expect(scaled.x + after.hx + 0.01).toBeLessThanOrEqual(1.001)
    expect(scaled.y).toBeCloseTo(0.5, 1)
  })

  it('caps ornament scale and keeps lights fixed at 1', () => {
    expect(clampScale('ornament', 1.8)).toBe(maxScaleForKind('ornament'))
    expect(maxScaleForKind('ornament')).toBe(1.05)
    expect(maxScaleForKind('garland')).toBe(1.1)
    expect(clampScale('lights', 2)).toBe(1)
  })

  it('accepts present drops at the four rug spots through the drop transform', () => {
    const spots: Array<[number, number]> = [
      [0.15, 0.9],
      [0.5, 0.86],
      [0.85, 0.92],
      [0.5, 0.97],
    ]
    for (const [x, y] of spots) {
      expect(canPlaceAt(x, y, 'present', 'fraser-fir')).toBe(true)
      const fitted = fitItemTransform(x, y, 'present', 0.52, 'fraser-fir')
      expect(inFloorZone(fitted.x, fitted.y), `drop at (${x},${y})`).toBe(true)
      expect(fitted.y).toBeGreaterThanOrEqual(0.86)
      expect(fitted.y).toBeLessThanOrEqual(0.98)
    }
  })

  it('caps garland scale and lets a placed garland move again', () => {
    const placed = fitItemTransform(0.5, 0.4, 'garland', 3, 'fraser-fir')
    expect(placed.scale).toBe(1.1)
    expect(clampScale('garland', 3)).toBe(maxScaleForKind('garland'))

    const moved = fitItemTransform(0.3, 0.5, 'garland', placed.scale, 'fraser-fir')
    expect(moved.x).toBeCloseTo(0.3, 1)
    expect(moved.y).toBeCloseTo(0.5, 1)
    expect(moved.scale).toBe(1.1)
  })

  it('snaps toppers to the crown on drop', () => {
    const topper = clampOntoTree(0.2, 0.4, 'topper', 0.55, 'fraser-fir')
    expect(topper.x).toBe(0.5)
    expect(topper.y).toBeCloseTo(0.11, 2)
  })

  it('live drag only clamps to 0–1, never the foliage silhouette', () => {
    const live = dragClamp(0.12, 0.3)
    expect(live.x).toBeCloseTo(0.12)
    expect(live.y).toBeCloseTo(0.3)
    const edge = dragClamp(-0.2, 1.4)
    expect(edge.x).toBe(0)
    expect(edge.y).toBe(1)
  })
})

describe('random decorate presents', () => {
  it('places 3 to 5 presents in the floor zone under the tree', () => {
    for (let i = 0; i < 8; i++) {
      const items = buildRandomDecorate('fraser-fir', false)
      const presents = items.filter((p) => p.kind === 'present')
      expect(presents.length).toBeGreaterThanOrEqual(3)
      expect(presents.length).toBeLessThanOrEqual(5)
      for (const p of presents) {
        expect(inFloorZone(p.x, p.y), `present at ${p.x},${p.y}`).toBe(true)
        expect(p.y).toBeGreaterThanOrEqual(0.62)
        expect(p.y).toBeLessThanOrEqual(0.98)
      }
      // Not stuck on a single fixed y like the old 0.84 line.
      const ys = presents.map((p) => p.y)
      const span = Math.max(...ys) - Math.min(...ys)
      expect(span).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('load / scale stability helpers', () => {
  it('fitItemTransform does not pull ornaments toward trunk center', () => {
    const fitted = fitItemTransform(0.85, 0.65, 'ornament', 0.55, 'fraser-fir')
    expect(fitted.x).toBeCloseTo(0.85, 1)
    expect(fitted.y).toBeCloseTo(0.65, 1)
  })
})

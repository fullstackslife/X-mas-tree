import { describe, expect, it } from 'vitest'
import {
  clampOntoTree,
  clampScale,
  dragClamp,
  fitItemTransform,
  isNearTree,
  isUnderTreeFloor,
  itemHalfExtents,
  maxScaleForKind,
  treeHalfWidthAt,
} from './placement'

describe('placement', () => {
  it('caps ornament scale so items stay tree-sized', () => {
    expect(clampScale('ornament', 1.8)).toBe(maxScaleForKind('ornament'))
    expect(clampScale('ornament', 0.05)).toBe(0.28)
    expect(clampScale('lights', 2)).toBe(1)
  })

  it('accepts ornaments near the foliage, not only dead-center', () => {
    expect(isNearTree(0.5, 0.4, 'ornament', 'fraser-fir')).toBe(true)
    expect(isNearTree(0.28, 0.45, 'ornament', 'fraser-fir')).toBe(true)
    expect(isNearTree(0.05, 0.2, 'ornament', 'fraser-fir')).toBe(false)
    expect(isNearTree(0.5, 0.55, 'ornament', 'pencil-pine')).toBe(true)
  })

  it('lets presents sit under and around the tree stand', () => {
    expect(isUnderTreeFloor(0.5, 0.85)).toBe(true)
    expect(isUnderTreeFloor(0.2, 0.78)).toBe(true)
    expect(isUnderTreeFloor(0.8, 0.9)).toBe(true)
    expect(isUnderTreeFloor(0.5, 0.96)).toBe(true)
    expect(isNearTree(0.35, 0.7, 'present', 'fraser-fir')).toBe(true)
    expect(isNearTree(0.5, 0.4, 'present', 'fraser-fir')).toBe(false)

    const settled = clampOntoTree(0.3, 0.95, 'present', 0.55, 'fraser-fir')
    expect(settled.y).toBeGreaterThanOrEqual(0.68)
    expect(settled.y).toBeGreaterThan(0.9)
    expect(settled.y).toBeLessThanOrEqual(0.96)
    expect(settled.x).toBeCloseTo(0.3, 1)
  })

  it('keeps live drag free while still on-stage', () => {
    const live = dragClamp(0.12, 0.3, 'ornament', 0.55, 'fraser-fir')
    expect(live.x).toBeCloseTo(0.12, 1)
    expect(live.y).toBeCloseTo(0.3, 1)

    const off = dragClamp(-0.2, 1.4, 'ornament', 0.55, 'fraser-fir')
    expect(off.x).toBeGreaterThan(0)
    expect(off.y).toBeLessThan(1)
  })

  it('clamps oversized edge placements so items are not cut off', () => {
    const fitted = fitItemTransform(0.02, 0.02, 'ornament', 1.1, 'fraser-fir')
    const { hx, hy } = itemHalfExtents('ornament', fitted.scale, 'fraser-fir')
    expect(fitted.x).toBeGreaterThanOrEqual(hx)
    expect(fitted.y).toBeGreaterThanOrEqual(hy)
    expect(fitted.x + hx).toBeLessThanOrEqual(1)
    expect(fitted.y + hy).toBeLessThanOrEqual(1)
  })

  it('snaps toppers to the crown without leaving the stage', () => {
    const topper = clampOntoTree(0.2, 0.4, 'topper', 0.55, 'fraser-fir')
    expect(topper.x).toBeGreaterThan(0.4)
    expect(topper.x).toBeLessThan(0.6)
    expect(topper.y).toBeGreaterThan(0.05)
    expect(topper.y).toBeLessThan(0.2)
  })

  it('widens foliage toward the base', () => {
    expect(treeHalfWidthAt(0.75, 'fraser-fir')).toBeGreaterThan(
      treeHalfWidthAt(0.2, 'fraser-fir'),
    )
    expect(treeHalfWidthAt(0.5, 'pencil-pine')).toBeLessThan(
      treeHalfWidthAt(0.5, 'fraser-fir'),
    )
  })
})

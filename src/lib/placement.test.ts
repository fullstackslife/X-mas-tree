import { describe, expect, it } from 'vitest'
import {
  clampOntoTree,
  clampScale,
  fitItemTransform,
  isNearTree,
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

  it('keeps ornaments inside the tapered tree silhouette', () => {
    expect(isNearTree(0.5, 0.4, 'ornament', 'fraser-fir')).toBe(true)
    expect(isNearTree(0.12, 0.25, 'ornament', 'fraser-fir')).toBe(false)
    expect(isNearTree(0.5, 0.95, 'ornament', 'fraser-fir')).toBe(false)
    // Slim trees reject wide placements near the tip.
    expect(isNearTree(0.35, 0.2, 'ornament', 'pencil-pine')).toBe(false)
    expect(isNearTree(0.5, 0.55, 'ornament', 'pencil-pine')).toBe(true)
  })

  it('clamps oversized edge placements so items are not cut off', () => {
    const fitted = fitItemTransform(0.02, 0.02, 'ornament', 1.1, 'fraser-fir')
    const { hx, hy } = itemHalfExtents('ornament', fitted.scale, 'fraser-fir')
    expect(fitted.x).toBeGreaterThanOrEqual(hx)
    expect(fitted.y).toBeGreaterThanOrEqual(hy)
    expect(fitted.x + hx).toBeLessThanOrEqual(1)
    expect(fitted.y + hy).toBeLessThanOrEqual(1)
  })

  it('keeps slim-tree ornaments smaller and more centered', () => {
    const fitted = fitItemTransform(0.2, 0.4, 'ornament', 1.05, 'pencil-pine')
    expect(fitted.scale).toBeLessThanOrEqual(0.85)
    expect(Math.abs(fitted.x - 0.5)).toBeLessThan(0.12)
  })

  it('snaps toppers to the crown without leaving the stage', () => {
    const topper = clampOntoTree(0.2, 0.4, 'topper', 0.55, 'fraser-fir')
    expect(topper.x).toBe(0.5)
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

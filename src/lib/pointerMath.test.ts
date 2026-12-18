import { describe, expect, it } from 'vitest'
import {
  clientToStage,
  grabOffsetFrom,
  positionFromPointer,
  stageDeltaPx,
} from './pointerMath'

describe('pointerMath', () => {
  it('drops at a known stage coordinate within 4px at 800px and 400px widths', () => {
    for (const width of [800, 400]) {
      const height = width / 0.72
      const rect = { left: 100, top: 50, width, height }

      // User aims at stage (0.35, 0.42) — the item center should land there when
      // grab offset is zero (palette ghost / centered grab).
      const target = { x: 0.35, y: 0.42 }
      const clientX = rect.left + target.x * rect.width
      const clientY = rect.top + target.y * rect.height
      const pointer = clientToStage(clientX, clientY, rect)
      const placed = positionFromPointer(pointer, { x: 0, y: 0 })

      expect(stageDeltaPx(placed, target, width, height)).toBeLessThanOrEqual(4)
    }
  })

  it('preserves grab offset so off-center grabs do not jump', () => {
    const item = { x: 0.5, y: 0.4 }
    const pointerAtGrab = { x: 0.55, y: 0.45 }
    const grab = grabOffsetFrom(pointerAtGrab, item)
    expect(grab.x).toBeCloseTo(0.05)
    expect(grab.y).toBeCloseTo(0.05)

    // Pointer moves to a new spot; item center tracks with the same offset.
    const pointerNow = { x: 0.7, y: 0.6 }
    const next = positionFromPointer(pointerNow, grab)
    expect(next.x).toBeCloseTo(0.65)
    expect(next.y).toBeCloseTo(0.55)
  })
})

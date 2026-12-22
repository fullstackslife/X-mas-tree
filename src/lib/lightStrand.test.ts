import { describe, expect, it } from 'vitest'
import {
  BULB_SPACING,
  DEFAULT_LEGACY_LIGHT_POINTS,
  buildSegments,
  deserializePoints,
  insertAnchor,
  isValidStrand,
  migrateLegacyLightPoints,
  moveAnchor,
  placeBulbs,
  removeAnchor,
  sagAmount,
  sagMidpoint,
  sampleStrandPath,
  serializePoints,
  strandPathD,
} from './lightStrand'

describe('lightStrand', () => {
  it('sags below a flat span, deeper for longer spans', () => {
    const longA = { x: 0.2, y: 0.3 }
    const longB = { x: 0.8, y: 0.3 }
    const shortA = { x: 0.4, y: 0.3 }
    const shortB = { x: 0.6, y: 0.3 }

    const longMid = sagMidpoint(longA, longB)
    const shortMid = sagMidpoint(shortA, shortB)

    expect(longMid.y).toBeGreaterThan(0.3)
    expect(shortMid.y).toBeGreaterThan(0.3)
    expect(longMid.y).toBeGreaterThan(shortMid.y)
    expect(sagAmount(longA, longB)).toBeGreaterThan(sagAmount(shortA, shortB))
  })

  it('uses sag = clamp(span * 0.22, 0.02, 0.14)', () => {
    const flat = (dx: number) => sagAmount({ x: 0, y: 0.5 }, { x: dx, y: 0.5 })
    expect(flat(0.05)).toBeCloseTo(0.02)
    expect(flat(0.4)).toBeCloseTo(0.4 * 0.22)
    expect(flat(0.95)).toBeCloseTo(0.14)
  })

  it('recalculates both adjacent sags when a middle anchor moves', () => {
    const points = [
      { x: 0.2, y: 0.3 },
      { x: 0.5, y: 0.4 },
      { x: 0.8, y: 0.3 },
    ]
    const before = buildSegments(points)
    const moved = moveAnchor(points, 1, { x: 0.35, y: 0.4 })
    const after = buildSegments(moved)

    expect(after).toHaveLength(2)
    expect(after[0].sag).not.toBeCloseTo(before[0].sag)
    expect(after[1].sag).not.toBeCloseTo(before[1].sag)
    expect(after[0].control).not.toEqual(before[0].control)
    expect(after[1].control).not.toEqual(before[1].control)
  })

  it('migrates a legacy single-item light save to the preset strand', () => {
    const migrated = migrateLegacyLightPoints(undefined)
    expect(migrated).toEqual(DEFAULT_LEGACY_LIGHT_POINTS)
    expect(migrated).toHaveLength(7)
    expect(migrateLegacyLightPoints([{ x: 0.5, y: 0.5 }])).toHaveLength(7)

    const two = [
      { x: 0.2, y: 0.3 },
      { x: 0.8, y: 0.4 },
    ]
    expect(migrateLegacyLightPoints(two)).toEqual(two)
  })

  it('places a bulb count based on arc length at the configured spacing', () => {
    const points = [
      { x: 0.2, y: 0.3 },
      { x: 0.8, y: 0.3 },
    ]
    const samples = sampleStrandPath(points, 32)
    let total = 0
    for (let i = 1; i < samples.length; i++) {
      total += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y)
    }
    const expected = Math.max(2, Math.round(total / BULB_SPACING)) - 1
    expect(placeBulbs(points)).toHaveLength(expected)
  })

  it('bows steep / near-vertical spans off the chord so they do not read as straight lines', () => {
    const a = { x: 0.48, y: 0.22 }
    const b = { x: 0.52, y: 0.58 }
    const mid = sagMidpoint(a, b)
    const chordX = (a.x + b.x) / 2
    const chordY = (a.y + b.y) / 2
    // Must leave the chord sideways (pencil-pine zigzags).
    expect(Math.abs(mid.x - chordX)).toBeGreaterThan(0.015)
    // Still hangs at or below the chord midpoint.
    expect(mid.y).toBeGreaterThanOrEqual(chordY - 1e-9)
    expect(sagAmount(a, b)).toBeGreaterThanOrEqual(0.028)
  })

  it('never bulges above the higher anchor in the middle third', () => {
    const cases: Array<[ { x: number; y: number }, { x: number; y: number } ]> = [
      [{ x: 0.2, y: 0.3 }, { x: 0.8, y: 0.3 }],
      [{ x: 0.25, y: 0.2 }, { x: 0.75, y: 0.5 }],
      [{ x: 0.3, y: 0.55 }, { x: 0.7, y: 0.25 }],
      [{ x: 0.45, y: 0.4 }, { x: 0.55, y: 0.7 }],
    ]

    for (const [a, b] of cases) {
      const ceiling = Math.min(a.y, b.y)
      const samples = sampleStrandPath([a, b], 40)
      const start = Math.floor(samples.length / 3)
      const end = Math.ceil((samples.length * 2) / 3)
      for (let i = start; i < end; i++) {
        expect(samples[i].y).toBeGreaterThanOrEqual(ceiling - 1e-9)
      }
    }
  })

  it('places bulbs on the curve in order, more for longer strands', () => {
    const short = placeBulbs([
      { x: 0.4, y: 0.3 },
      { x: 0.6, y: 0.3 },
    ])
    const long = placeBulbs([
      { x: 0.15, y: 0.25 },
      { x: 0.5, y: 0.35 },
      { x: 0.85, y: 0.25 },
      { x: 0.3, y: 0.55 },
      { x: 0.7, y: 0.55 },
    ])

    expect(short.length).toBeGreaterThan(0)
    expect(long.length).toBeGreaterThan(short.length)

    for (let i = 1; i < long.length; i++) {
      // Rough progression along the strand (not strictly increasing x).
      expect(Number.isFinite(long[i].x)).toBe(true)
      expect(Number.isFinite(long[i].y)).toBe(true)
    }

    // Bulbs hang below the wire (drop applied).
    const mid = sagMidpoint({ x: 0.2, y: 0.3 }, { x: 0.8, y: 0.3 })
    const flatBulbs = placeBulbs([
      { x: 0.2, y: 0.3 },
      { x: 0.8, y: 0.3 },
    ])
    expect(flatBulbs.some((b) => b.y > mid.y)).toBe(true)
  })

  it('add/remove/move points keep a valid finite path', () => {
    let pts = [
      { x: 0.2, y: 0.3 },
      { x: 0.5, y: 0.4 },
      { x: 0.8, y: 0.3 },
    ]
    pts = insertAnchor(pts, 1, { x: 0.65, y: 0.45 })
    expect(pts).toHaveLength(4)
    pts = moveAnchor(pts, 2, { x: 0.7, y: 0.55 })
    pts = removeAnchor(pts, 1)
    expect(pts).toHaveLength(3)
    expect(isValidStrand(pts)).toBe(true)

    const d = strandPathD(pts)
    expect(d.includes('NaN')).toBe(false)
    for (const p of sampleStrandPath(pts)) {
      expect(Number.isFinite(p.x)).toBe(true)
      expect(Number.isFinite(p.y)).toBe(true)
    }
  })

  it('serializes 2-point and 7-point strands identically on reload', () => {
    const two = [
      { x: 0.22, y: 0.28 },
      { x: 0.78, y: 0.4 },
    ]
    const seven = [
      { x: 0.22, y: 0.28 },
      { x: 0.5, y: 0.36 },
      { x: 0.78, y: 0.28 },
      { x: 0.3, y: 0.55 },
      { x: 0.7, y: 0.55 },
      { x: 0.4, y: 0.78 },
      { x: 0.62, y: 0.78 },
    ]

    for (const pts of [two, seven]) {
      const round = deserializePoints(serializePoints(pts))
      expect(round).toEqual(pts)
      expect(isValidStrand(round)).toBe(true)
    }
  })
})

export interface StrandPoint {
  x: number
  y: number
}

export interface StrandBulb {
  x: number
  y: number
  /** Angle of the wire tangent at the bulb (radians). */
  tangent: number
}

export interface StrandSegment {
  a: StrandPoint
  b: StrandPoint
  /** Quadratic Bezier control point that creates the sag. */
  control: StrandPoint
  sag: number
}

export const DEFAULT_LEGACY_LIGHT_POINTS: StrandPoint[] = [
  { x: 0.22, y: 0.28 },
  { x: 0.5, y: 0.36 },
  { x: 0.78, y: 0.28 },
  { x: 0.3, y: 0.55 },
  { x: 0.7, y: 0.55 },
  { x: 0.4, y: 0.78 },
  { x: 0.62, y: 0.78 },
]

export const BULB_SPACING = 0.042
export const BULB_DROP = 0.012

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function spanDistance(a: StrandPoint, b: StrandPoint): number {
  // Include vertical reach strongly so slim-tree zigzags still get visible sag.
  const dx = Math.abs(b.x - a.x)
  const dy = Math.abs(b.y - a.y)
  return Math.max(dx, dy * 0.85, Math.hypot(dx, dy) * 0.55)
}

/** Sag depth in stage units — deeper for longer spans, never upward. */
export function sagAmount(a: StrandPoint, b: StrandPoint): number {
  return clamp(spanDistance(a, b) * 0.26, 0.028, 0.16)
}

/**
 * Bias of the sag low-point along the chord (0..1).
 * Shifts toward the visually lower anchor (larger y).
 */
export function sagBias(a: StrandPoint, b: StrandPoint): number {
  const dy = b.y - a.y
  const span = Math.max(spanDistance(a, b), 1e-6)
  const shift = clamp(Math.abs(dy) / span, 0, 1) * 0.28
  return clamp(0.5 + Math.sign(dy) * shift, 0.28, 0.72)
}

/**
 * Desired curve midpoint for a span. Flat spans sag straight down (+y).
 * Steep / near-vertical spans also bow sideways — pure +y stays on the chord
 * and reads as a straight line (common on pencil-pine zigzags).
 */
export function sagDesired(a: StrandPoint, b: StrandPoint): StrandPoint {
  const sag = sagAmount(a, b)
  const t = sagBias(a, b)
  const midX = a.x + (b.x - a.x) * t
  const midY = a.y + (b.y - a.y) * t
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1e-6
  const ux = dx / len
  const uy = dy / len
  // Perpendicular; prefer the side with downward (+y) bias, else away from trunk center.
  let px = -uy
  let py = ux
  if (py < -1e-9 || (Math.abs(py) <= 1e-9 && (midX - 0.5) * px < 0)) {
    px = -px
    py = -py
  }
  const steep = clamp(Math.abs(uy), 0, 1)
  const w = steep * steep
  return {
    x: midX + px * sag * w,
    y: midY + sag * (1 - 0.25 * w) + py * sag * w * 0.35,
  }
}

export function segmentControl(a: StrandPoint, b: StrandPoint): StrandPoint {
  const desired = sagDesired(a, b)
  // Quadratic Bezier: B(0.5) = 0.5*C + 0.25*(A+B)  =>  C = 2*desired - 0.5*(A+B)
  return {
    x: 2 * desired.x - 0.5 * (a.x + b.x),
    y: 2 * desired.y - 0.5 * (a.y + b.y),
  }
}

export function buildSegments(points: StrandPoint[]): StrandSegment[] {
  const segs: StrandSegment[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    segs.push({
      a,
      b,
      control: segmentControl(a, b),
      sag: sagAmount(a, b),
    })
  }
  return segs
}

export function bezierPoint(a: StrandPoint, c: StrandPoint, b: StrandPoint, t: number): StrandPoint {
  const u = 1 - t
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  }
}

export function bezierTangent(a: StrandPoint, c: StrandPoint, b: StrandPoint, t: number): StrandPoint {
  // dB/dt = 2(1-t)(C-A) + 2t(B-C)
  return {
    x: 2 * (1 - t) * (c.x - a.x) + 2 * t * (b.x - c.x),
    y: 2 * (1 - t) * (c.y - a.y) + 2 * t * (b.y - c.y),
  }
}

function sampleSegment(
  a: StrandPoint,
  c: StrandPoint,
  b: StrandPoint,
  steps = 24,
): StrandPoint[] {
  const out: StrandPoint[] = []
  for (let i = 0; i <= steps; i++) {
    out.push(bezierPoint(a, c, b, i / steps))
  }
  return out
}

export function sampleStrandPath(points: StrandPoint[], stepsPerSeg = 24): StrandPoint[] {
  if (points.length === 0) return []
  if (points.length === 1) return [{ ...points[0] }]
  const path: StrandPoint[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const c = segmentControl(a, b)
    const samples = sampleSegment(a, c, b, stepsPerSeg)
    for (let j = 0; j < samples.length; j++) {
      if (i > 0 && j === 0) continue
      path.push(samples[j])
    }
  }
  return path
}

function polylineLength(samples: StrandPoint[]): number {
  let len = 0
  for (let i = 1; i < samples.length; i++) {
    len += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y)
  }
  return len
}

/** Midpoint of a single sag (approximate Bezier t=0.5), for tests / insert UI. */
export function sagMidpoint(a: StrandPoint, b: StrandPoint): StrandPoint {
  const c = segmentControl(a, b)
  return bezierPoint(a, c, b, 0.5)
}

/**
 * Bulbs spaced evenly by arc length along the curved wire.
 * Each bulb hangs slightly below the wire on a tiny stem.
 */
export function placeBulbs(
  points: StrandPoint[],
  spacing = BULB_SPACING,
  drop = BULB_DROP,
): StrandBulb[] {
  if (points.length < 2) return []
  const samples = sampleStrandPath(points, 32)
  const total = polylineLength(samples)
  if (total < 1e-6) return []

  const count = Math.max(2, Math.round(total / spacing))
  const step = total / count
  const bulbs: StrandBulb[] = []

  let segIdx = 0
  let segStart = 0
  let walked = 0

  const segLens: number[] = []
  for (let i = 1; i < samples.length; i++) {
    segLens.push(Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y))
  }

  for (let n = 1; n < count; n++) {
    const target = n * step
    while (segIdx < segLens.length && walked + segLens[segIdx] < target) {
      walked += segLens[segIdx]
      segStart = segIdx + 1
      segIdx++
    }
    if (segIdx >= segLens.length) break
    const local = (target - walked) / Math.max(segLens[segIdx], 1e-9)
    const p0 = samples[segStart]
    const p1 = samples[segStart + 1]
    const x = p0.x + (p1.x - p0.x) * local
    const y = p0.y + (p1.y - p0.y) * local
    const tangent = Math.atan2(p1.y - p0.y, p1.x - p0.x)
    bulbs.push({ x, y: y + drop, tangent })
  }
  return bulbs
}

/** SVG path `d` for the full strand in viewBox units (0–100 maps to stage 0–1). */
export function strandPathD(points: StrandPoint[], scale = 100): string {
  if (points.length === 0) return ''
  if (points.length === 1) {
    return `M ${points[0].x * scale} ${points[0].y * scale}`
  }
  const parts: string[] = [`M ${points[0].x * scale} ${points[0].y * scale}`]
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const c = segmentControl(a, b)
    parts.push(
      `Q ${c.x * scale} ${c.y * scale} ${b.x * scale} ${b.y * scale}`,
    )
  }
  return parts.join(' ')
}

export function clampPointToStage(p: StrandPoint, margin = 0.02): StrandPoint {
  return {
    x: clamp(p.x, margin, 1 - margin),
    y: clamp(p.y, margin, 1 - margin),
  }
}

export function moveAnchor(
  points: StrandPoint[],
  index: number,
  next: StrandPoint,
  softClamp = false,
): StrandPoint[] {
  if (index < 0 || index >= points.length) return points.map((p) => ({ ...p }))
  const pt = softClamp ? clampPointToStage(next) : { ...next }
  return points.map((p, i) => (i === index ? pt : { ...p }))
}

export function insertAnchor(
  points: StrandPoint[],
  afterIndex: number,
  point: StrandPoint,
): StrandPoint[] {
  if (points.length < 1) return [{ ...point }]
  const idx = clamp(afterIndex, 0, points.length - 1)
  const next = points.map((p) => ({ ...p }))
  next.splice(idx + 1, 0, { ...point })
  return next
}

/** Insert at the sag midpoint of the segment nearest to `point`. */
export function insertAnchorNear(
  points: StrandPoint[],
  point: StrandPoint,
): StrandPoint[] {
  if (points.length < 2) return [...points, { ...point }]
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < points.length - 1; i++) {
    const mid = sagMidpoint(points[i], points[i + 1])
    const d = Math.hypot(mid.x - point.x, mid.y - point.y)
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  }
  return insertAnchor(points, best, sagMidpoint(points[best], points[best + 1]))
}

export function removeAnchor(points: StrandPoint[], index: number): StrandPoint[] {
  if (points.length <= 2) return points.map((p) => ({ ...p }))
  return points.filter((_, i) => i !== index)
}

export function serializePoints(points: StrandPoint[]): string {
  return JSON.stringify(points.map((p) => ({ x: p.x, y: p.y })))
}

export function deserializePoints(raw: string): StrandPoint[] {
  const parsed = JSON.parse(raw) as StrandPoint[]
  return parsed.map((p) => ({ x: Number(p.x), y: Number(p.y) }))
}

export function isValidStrand(points: StrandPoint[] | undefined): boolean {
  if (!points || points.length < 2) return false
  return points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
}

export function migrateLegacyLightPoints(
  points: StrandPoint[] | undefined,
): StrandPoint[] {
  if (isValidStrand(points)) return points!.map((p) => ({ x: p.x, y: p.y }))
  return DEFAULT_LEGACY_LIGHT_POINTS.map((p) => ({ ...p }))
}

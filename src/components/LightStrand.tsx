import { useMemo } from 'react'
import {
  placeBulbs,
  strandPathD,
  type StrandPoint,
} from '../lib/lightStrand'
import type { LightMode, LightStyle } from '../types'

const WARM = ['#ffe7b0', '#ffd27a', '#fff1cc']
const MULTI = ['#ff5a5a', '#5ad1ff', '#7dff8a', '#ffd24d', '#ff7ad9']

export function LightStrand({
  points,
  style,
  mode,
  selected,
  showAnchors,
  drafting = false,
  onSelect,
  onAnchorPointerDown,
  onBulbClick,
}: {
  points: StrandPoint[]
  style: LightStyle
  mode: LightMode
  selected: boolean
  showAnchors?: boolean
  drafting?: boolean
  onSelect?: () => void
  onAnchorPointerDown?: (index: number, e: React.PointerEvent) => void
  onBulbClick?: () => void
}) {
  const palette = style === 'warm-white' ? WARM : MULTI
  const off = mode === 'off'
  const twinkle = mode === 'twinkle' || style === 'twinkle'
  const bulbs = useMemo(() => placeBulbs(points), [points])
  const pathD = useMemo(() => strandPathD(points, 100), [points])

  if (points.length === 0) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-[5]" data-kind="lights">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
      >
        {/* Wire — never captures pointer so ornaments can be placed through it. */}
        <path
          d={pathD}
          fill="none"
          stroke={drafting ? '#1a4d28' : '#1f3d28'}
          strokeWidth={drafting ? 0.55 : 0.45}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={drafting ? 0.75 : 0.9}
          vectorEffect="non-scaling-stroke"
          style={{ pointerEvents: 'none' }}
        />
        {bulbs.map((bulb, i) => (
          <line
            key={`stem-${i}`}
            x1={bulb.x * 100}
            y1={(bulb.y - 0.012) * 100}
            x2={bulb.x * 100}
            y2={bulb.y * 100}
            stroke="#1f3d28"
            strokeWidth={0.25}
            opacity={0.7}
          />
        ))}
      </svg>

      {bulbs.map((bulb, i) => {
        const color = palette[i % palette.length]
        return (
          <button
            key={`bulb-${i}`}
            type="button"
            className={`absolute z-[6] touch-none rounded-full ${
              twinkle && !off ? 'bulb-twinkle' : ''
            }`}
            style={{
              left: `${bulb.x * 100}%`,
              top: `${bulb.y * 100}%`,
              width: 8,
              height: 8,
              padding: 0,
              transform: 'translate(-50%, -50%)',
              background: off ? '#6b7280' : color,
              opacity: off ? 0.35 : 0.95,
              boxShadow: off ? 'none' : `0 0 6px ${color}`,
              animationDelay: `${(i % 6) * 0.18}s`,
              // Tiny hit target only — never block drops onto the same spot.
              pointerEvents: drafting || selected ? 'auto' : 'auto',
            }}
            aria-label="Light bulb"
            onClick={(e) => {
              e.stopPropagation()
              onBulbClick?.()
              onSelect?.()
            }}
          />
        )
      })}

      {(showAnchors || selected || drafting) &&
        points.map((p, i) => (
          <button
            key={`anchor-${i}`}
            type="button"
            className={`absolute z-20 touch-none rounded-full border-2 ${
              drafting
                ? 'h-3.5 w-3.5 border-amber-200 bg-amber-300 shadow-[0_0_10px_rgba(255,220,120,0.9)]'
                : selected
                  ? 'h-3.5 w-3.5 border-amber-100 bg-amber-400 shadow-[0_0_8px_rgba(255,200,80,0.85)]'
                  : 'h-2.5 w-2.5 border-amber-200/80 bg-amber-300/90'
            }`}
            style={{
              left: `${p.x * 100}%`,
              top: `${p.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'auto',
            }}
            aria-label={`Light anchor ${i + 1}`}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.()
            }}
            onPointerDown={(e) => {
              e.stopPropagation()
              onSelect?.()
              onAnchorPointerDown?.(i, e)
            }}
          />
        ))}
    </div>
  )
}

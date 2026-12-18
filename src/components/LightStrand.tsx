import type { LightMode, LightStyle, TreeId } from '../types'
import { baseWidthFraction } from '../lib/placement'

const WARM = ['#ffe7b0', '#ffd27a', '#fff1cc']
const MULTI = ['#ff5a5a', '#5ad1ff', '#7dff8a', '#ffd24d', '#ff7ad9']

export function LightStrand({
  style,
  mode,
  selected,
  treeId,
  onClick,
}: {
  style: LightStyle
  mode: LightMode
  selected: boolean
  treeId: TreeId
  onClick: () => void
}) {
  const colors = style === 'warm-white' ? WARM : MULTI
  const bulbs = Array.from({ length: 18 }, (_, i) => i)
  const off = mode === 'off'
  const twinkle = mode === 'twinkle' || style === 'twinkle'
  const narrow = treeId === 'pencil-pine' || treeId === 'charlie-brown'
  const widthPct = baseWidthFraction('lights', treeId) * 100
  // SVG path amplitude: keep wires inside the foliage for slim trees.
  const sway = narrow ? 14 : 28

  return (
    <button
      type="button"
      className={`absolute left-1/2 top-[16%] h-[60%] -translate-x-1/2 ${selected ? 'ring-2 ring-amber-300/80 rounded-full' : ''}`}
      style={{ width: `${widthPct}%` }}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={`Light strand ${mode}. Click to cycle.`}
    >
      <svg viewBox="0 0 100 120" className="h-full w-full overflow-visible">
        <path
          d={`M${50 - sway * 0.9} 18 C ${50 - sway * 0.35} 34, ${50 - sway * 0.55} 50, ${50 - sway * 0.2} 62 S ${50 - sway * 0.15} 88, ${50 + sway * 0.35} 96 S ${50 + sway * 0.7} 108, ${50 + sway * 0.75} 112`}
          fill="none"
          stroke="#2f6b3a"
          strokeWidth="1.2"
          opacity={0.55}
        />
        <path
          d={`M${50 + sway * 0.9} 18 C ${50 + sway * 0.35} 34, ${50 + sway * 0.55} 50, ${50 + sway * 0.2} 62 S ${50 + sway * 0.15} 88, ${50 - sway * 0.35} 96 S ${50 - sway * 0.7} 108, ${50 - sway * 0.75} 112`}
          fill="none"
          stroke="#2f6b3a"
          strokeWidth="1.2"
          opacity={0.55}
        />
        <path
          d="M50 12 C 42 36, 58 52, 46 72 S 58 96, 50 112"
          fill="none"
          stroke="#2f6b3a"
          strokeWidth="1.2"
          opacity={0.55}
        />
        {bulbs.map((i) => {
          const t = i / (bulbs.length - 1)
          const x = 50 + Math.sin(t * Math.PI * 2.4) * (sway - t * (sway * 0.28))
          const y = 14 + t * 95
          const color = colors[i % colors.length]
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={narrow ? 1.8 : 2.4}
              fill={color}
              className={twinkle && !off ? 'bulb-twinkle' : ''}
              style={{
                opacity: off ? 0.18 : 0.95,
                animationDelay: `${(i % 6) * 0.18}s`,
                filter: off ? 'none' : `drop-shadow(0 0 3px ${color})`,
              }}
            />
          )
        })}
      </svg>
    </button>
  )
}

import type { LightMode, LightStyle } from '../types'

const WARM = ['#ffe7b0', '#ffd27a', '#fff1cc']
const MULTI = ['#ff5a5a', '#5ad1ff', '#7dff8a', '#ffd24d', '#ff7ad9']

export function LightStrand({
  style,
  mode,
  selected,
  onClick,
}: {
  style: LightStyle
  mode: LightMode
  selected: boolean
  onClick: () => void
}) {
  const colors = style === 'warm-white' ? WARM : MULTI
  const bulbs = Array.from({ length: 18 }, (_, i) => i)
  const off = mode === 'off'
  const twinkle = mode === 'twinkle' || style === 'twinkle'

  return (
    <button
      type="button"
      className={`absolute left-1/2 top-[18%] h-[58%] w-[72%] -translate-x-1/2 ${selected ? 'ring-2 ring-amber-300/80 rounded-full' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={`Light strand ${mode}. Click to cycle.`}
    >
      <svg viewBox="0 0 100 120" className="h-full w-full overflow-visible">
        <path
          d="M12 18 C 28 34, 22 50, 38 62 S 52 88, 70 96 S 88 108, 90 112"
          fill="none"
          stroke="#2f6b3a"
          strokeWidth="1.2"
          opacity={0.55}
        />
        <path
          d="M88 18 C 72 34, 78 50, 62 62 S 48 88, 30 96 S 12 108, 10 112"
          fill="none"
          stroke="#2f6b3a"
          strokeWidth="1.2"
          opacity={0.55}
        />
        <path
          d="M50 12 C 34 36, 66 52, 40 72 S 70 96, 50 112"
          fill="none"
          stroke="#2f6b3a"
          strokeWidth="1.2"
          opacity={0.55}
        />
        {bulbs.map((i) => {
          const t = i / (bulbs.length - 1)
          const x = 50 + Math.sin(t * Math.PI * 2.4) * (28 - t * 8)
          const y = 14 + t * 95
          const color = colors[i % colors.length]
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.4}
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

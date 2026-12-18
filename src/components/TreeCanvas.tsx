import { getDecoration } from '../data/decorations'
import { getTree } from '../data/trees'
import type { BackgroundId, PlacedItem, TreeId } from '../types'
import cozy from '../assets/backgrounds/cozy-room.png'
import snowy from '../assets/backgrounds/snowy-window.png'
import { FallingSnow } from './FallingSnow'
import { LightStrand } from './LightStrand'

const BGS: Record<BackgroundId, string> = {
  'cozy-room': cozy,
  'snowy-window': snowy,
}

export function TreeCanvas({
  treeId,
  backgroundId,
  snowOn,
  treeLean,
  items,
  selectedId,
  ghost,
  canvasRef,
  onSelect,
  onBackgroundClick,
  onItemPointerDown,
  onCycleLight,
}: {
  treeId: TreeId
  backgroundId: BackgroundId
  snowOn: boolean
  treeLean: number
  items: PlacedItem[]
  selectedId: string | null
  ghost: { decorationId: string; x: number; y: number } | null
  canvasRef: React.RefObject<HTMLDivElement | null>
  onSelect: (id: string | null) => void
  onBackgroundClick: () => void
  onItemPointerDown: (id: string, e: React.PointerEvent) => void
  onCycleLight: (id: string) => void
}) {
  const tree = getTree(treeId)

      const sorted = [...items].sort((a, b) => {
    const order = { lights: 0, garland: 1, ornament: 2, topper: 3, present: 4, elf: 5 }
    return (order[a.kind] ?? 2) - (order[b.kind] ?? 2) || a.y - b.y
  })

  return (
    <div
      ref={canvasRef}
      className="relative h-full min-h-[420px] w-full overflow-hidden rounded-3xl shadow-2xl"
      onClick={onBackgroundClick}
    >
      <img
        src={BGS[backgroundId]}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25" />
      <FallingSnow active={snowOn} />

      <div className="absolute inset-0 flex items-end justify-center px-4 pb-4 pt-8">
        <div id="tree-stage" className="relative h-[88%] w-full max-w-xl">
          <img
            src={tree.src}
            alt={tree.name}
            className="tree-drop-shadow pointer-events-none absolute inset-0 m-auto h-full w-auto max-w-full object-contain transition-transform duration-500"
            style={{ transform: `rotate(${treeLean}deg)` }}
            draggable={false}
          />

          {sorted.map((item) => {
            const def = getDecoration(item.decorationId)
            if (!def) return null
            const selected = selectedId === item.id
            const sparkle = Boolean(item.sparkleUntil)

            if (item.kind === 'lights') {
              return (
                <LightStrand
                  key={item.id}
                  style={def.lightStyle ?? 'warm-white'}
                  mode={item.lightMode ?? 'on'}
                  selected={selected}
                  onClick={() => onCycleLight(item.id)}
                />
              )
            }

            return (
              <button
                key={item.id}
                type="button"
                className={`absolute touch-none -translate-x-1/2 -translate-y-1/2 ${
                  selected ? 'z-20 ring-2 ring-amber-300 rounded-lg' : 'z-10'
                } ${sparkle ? 'sparkle' : ''} ${item.kind === 'elf' && sparkle ? 'elf-wiggle' : ''}`}
                style={{
                  left: `${item.x * 100}%`,
                  top: `${item.y * 100}%`,
                  width:
                    item.kind === 'garland'
                      ? '70%'
                      : item.kind === 'topper'
                        ? '22%'
                        : item.kind === 'elf'
                          ? '18%'
                          : '14%',
                  transform: `translate(-50%, -50%) rotate(${item.rotation + (tree.leanOnPlace && item.kind === 'ornament' ? treeLean : 0)}deg) scaleX(${item.flipX ? -1 : 1}) scale(${item.scale})`,
                  filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.35))',
                }}
                data-kind={item.kind}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  onItemPointerDown(item.id, e)
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelect(item.id)
                }}
              >
                <img
                  src={def.src}
                  alt={def.name}
                  className="h-auto w-full select-none object-contain"
                  draggable={false}
                />
              </button>
            )
          })}

          {ghost && (
            <Ghost decorationId={ghost.decorationId} x={ghost.x} y={ghost.y} />
          )}
        </div>
      </div>
    </div>
  )
}

function Ghost({ decorationId, x, y }: { decorationId: string; x: number; y: number }) {
  const def = getDecoration(decorationId)
  if (!def) return null
  if (def.kind === 'lights') {
    return (
      <div
        className="pointer-events-none absolute left-1/2 top-[18%] h-[58%] w-[72%] -translate-x-1/2 opacity-60"
        style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
      />
    )
  }
  return (
    <img
      src={def.src}
      alt=""
      className="pointer-events-none absolute z-30 w-[14%] -translate-x-1/2 -translate-y-1/2 opacity-70"
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        transform: `translate(-50%, -50%) scale(${def.defaultScale})`,
        filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))',
      }}
      draggable={false}
    />
  )
}

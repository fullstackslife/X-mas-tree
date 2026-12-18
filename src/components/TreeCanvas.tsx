import { getDecoration } from '../data/decorations'
import { getTree } from '../data/trees'
import { baseWidthFraction } from '../lib/placement'
import type { StrandPoint } from '../lib/lightStrand'
import type { BackgroundId, LightStyle, PlacedItem, TreeId } from '../types'
import cozy from '../assets/backgrounds/cozy-room.png'
import snowy from '../assets/backgrounds/snowy-window.png'
import { FallingSnow } from './FallingSnow'
import { LightStrand } from './LightStrand'

const BGS: Record<BackgroundId, string> = {
  'cozy-room': cozy,
  'snowy-window': snowy,
}

function itemWidth(kind: PlacedItem['kind'], treeId: TreeId): string {
  return `${baseWidthFraction(kind, treeId) * 100}%`
}

export function TreeCanvas({
  treeId,
  backgroundId,
  snowOn,
  treeLean,
  items,
  selectedId,
  ghost,
  draftLights,
  lightsMode,
  canvasRef,
  onSelect,
  onBackgroundClick,
  onStageClick,
  onItemPointerDown,
  onLightAnchorPointerDown,
}: {
  treeId: TreeId
  backgroundId: BackgroundId
  snowOn: boolean
  treeLean: number
  items: PlacedItem[]
  selectedId: string | null
  ghost: { decorationId: string; x: number; y: number } | null
  draftLights: { style: LightStyle; points: StrandPoint[] } | null
  lightsMode: boolean
  canvasRef: React.RefObject<HTMLDivElement | null>
  onSelect: (id: string | null) => void
  onBackgroundClick: () => void
  onStageClick: (x: number, y: number, e: React.MouseEvent) => void
  onItemPointerDown: (id: string, e: React.PointerEvent) => void
  onLightAnchorPointerDown: (id: string, index: number, e: React.PointerEvent) => void
}) {
  const tree = getTree(treeId)

  const sorted = [...items].sort((a, b) => {
    const order = { lights: 0, garland: 1, ornament: 2, topper: 3, present: 4, elf: 5 }
    return (order[a.kind] ?? 2) - (order[b.kind] ?? 2) || a.y - b.y
  })

  return (
    <div
      ref={canvasRef}
      className={`relative h-full min-h-[420px] w-full overflow-hidden rounded-3xl shadow-2xl ${
        lightsMode ? 'cursor-crosshair' : ''
      }`}
      onClick={onBackgroundClick}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
        <img
          src={BGS[backgroundId]}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25" />
        <FallingSnow active={snowOn} />
      </div>

      <div className="absolute inset-0 flex items-end justify-center px-3 pb-5 pt-10 sm:px-5 sm:pb-6 sm:pt-12">
        <div
          id="tree-stage"
          className="relative h-[86%] w-full max-w-xl overflow-visible"
          onClick={(e) => {
            if (!lightsMode) return
            e.stopPropagation()
            const el = e.currentTarget
            const rect = el.getBoundingClientRect()
            const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
            const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
            onStageClick(x, y, e)
          }}
          onDoubleClick={(e) => {
            if (!lightsMode) return
            e.stopPropagation()
            const el = e.currentTarget
            const rect = el.getBoundingClientRect()
            const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
            const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
            onStageClick(x, y, e)
          }}
        >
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
              const pts = item.points ?? []
              return (
                <LightStrand
                  key={item.id}
                  points={pts}
                  style={item.lightStyle ?? def.lightStyle ?? 'warm-white'}
                  mode={item.lightMode ?? 'on'}
                  selected={selected}
                  showAnchors={selected}
                  onSelect={() => onSelect(item.id)}
                  onBulbClick={() => onSelect(item.id)}
                  onAnchorPointerDown={(index, e) => onLightAnchorPointerDown(item.id, index, e)}
                />
              )
            }

            return (
              <button
                key={item.id}
                type="button"
                className={`absolute touch-none ${
                  selected
                    ? 'z-30 ring-2 ring-amber-300 rounded-lg'
                    : item.kind === 'garland'
                      ? 'z-[12]'
                      : item.kind === 'present' || item.kind === 'elf'
                        ? 'z-[15]'
                        : 'z-10'
                } ${sparkle ? 'sparkle' : ''} ${item.kind === 'elf' && sparkle ? 'elf-wiggle' : ''}`}
                style={{
                  left: `${item.x * 100}%`,
                  top: `${item.y * 100}%`,
                  width: itemWidth(item.kind, treeId),
                  // Centering lives ONLY in this inline transform — never also add
                  // Tailwind -translate-* or items jump up-left (Bug A).
                  transform: `translate(-50%, -50%) rotate(${item.rotation + (tree.leanOnPlace && item.kind === 'ornament' ? treeLean : 0)}deg) scaleX(${item.flipX ? -1 : 1}) scale(${item.scale})`,
                  filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.35))',
                  pointerEvents: 'auto',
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

          {draftLights && (
            <LightStrand
              points={draftLights.points}
              style={draftLights.style}
              mode="on"
              selected={false}
              drafting
              showAnchors
            />
          )}

          {ghost && ghost.decorationId && (
            <Ghost decorationId={ghost.decorationId} x={ghost.x} y={ghost.y} treeId={treeId} />
          )}
        </div>
      </div>
    </div>
  )
}

function Ghost({
  decorationId,
  x,
  y,
  treeId,
}: {
  decorationId: string
  x: number
  y: number
  treeId: TreeId
}) {
  const def = getDecoration(decorationId)
  if (!def || def.kind === 'lights') return null
  return (
    <img
      src={def.src}
      alt=""
      className="pointer-events-none absolute z-30 opacity-70"
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: itemWidth(def.kind, treeId),
        transform: `translate(-50%, -50%) scale(${def.defaultScale})`,
        filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))',
      }}
      draggable={false}
    />
  )
}

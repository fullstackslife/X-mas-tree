import type { LightStyle, PlacedItem } from '../types'

export function Toolbar({
  canUndo,
  canRedo,
  soundOn,
  onUndo,
  onRedo,
  onClear,
  onRandom,
  onSurprise,
  onHideElf,
  onExport,
  onToggleSound,
  selected,
  onScale,
  onRotate,
  onFlip,
  onDelete,
  onCycleLightMode,
  onSetLightStyle,
  onAddLightPoint,
  onRemoveLightPoint,
  addingLightPoint,
}: {
  canUndo: boolean
  canRedo: boolean
  soundOn: boolean
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
  onRandom: () => void
  onSurprise: () => void
  onHideElf: () => void
  onExport: () => void
  onToggleSound: () => void
  selected: PlacedItem | null
  onScale: (delta: number) => void
  onRotate: (delta: number) => void
  onFlip: () => void
  onDelete: () => void
  onCycleLightMode: () => void
  onSetLightStyle: (style: LightStyle) => void
  onAddLightPoint: () => void
  onRemoveLightPoint: () => void
  addingLightPoint: boolean
}) {
  const btn =
    'rounded-full px-3 py-2 text-sm font-semibold shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed'
  const solid = `${btn} bg-[#8b1e1e] text-[#fff7e8] hover:bg-[#a32828]`
  const soft = `${btn} bg-[#fff7e8] text-[#3d1f14] hover:bg-white`
  const elf = `${btn} bg-emerald-700 text-[#fff7e8] hover:bg-emerald-600`
  const hasSelection = !!selected
  const isLights = selected?.kind === 'lights'

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={soft} onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" className={soft} onClick={onRedo} disabled={!canRedo}>
          Redo
        </button>
        <button type="button" className={soft} onClick={onClear}>
          Clear All
        </button>
        <button type="button" className={solid} onClick={onRandom}>
          Random Decorate
        </button>
        <button type="button" className={solid} onClick={onSurprise}>
          Surprise Me
        </button>
        <button type="button" className={elf} onClick={onHideElf}>
          Hide the Elf
        </button>
        <button type="button" className={solid} onClick={onExport}>
          Export PNG
        </button>
        <button type="button" className={soft} onClick={onToggleSound}>
          Sound {soundOn ? 'On' : 'Off'}
        </button>
      </div>

      {/* Keep this row mounted so selecting an item does not resize the tree. */}
      <div
        className={`flex min-h-[3.5rem] flex-wrap gap-2 rounded-2xl p-2 backdrop-blur-sm ${
          hasSelection ? 'bg-black/25 opacity-100' : 'pointer-events-none bg-transparent opacity-0'
        }`}
        aria-hidden={!hasSelection}
      >
        {isLights ? (
          <>
            <button
              type="button"
              className={`${soft} ${addingLightPoint ? 'ring-2 ring-amber-300' : ''}`}
              onClick={onAddLightPoint}
              disabled={!hasSelection}
            >
              {addingLightPoint ? 'Click Strand…' : 'Add Point'}
            </button>
            <button
              type="button"
              className={soft}
              onClick={onRemoveLightPoint}
              disabled={!hasSelection || (selected?.points?.length ?? 0) <= 2}
            >
              Delete Point
            </button>
            <button type="button" className={soft} onClick={onCycleLightMode} disabled={!hasSelection}>
              Mode: {selected?.lightMode ?? 'on'}
            </button>
            <button
              type="button"
              className={soft}
              onClick={() => onSetLightStyle('warm-white')}
              disabled={!hasSelection}
            >
              Warm
            </button>
            <button
              type="button"
              className={soft}
              onClick={() => onSetLightStyle('multicolor')}
              disabled={!hasSelection}
            >
              Multicolor
            </button>
            <button
              type="button"
              className={soft}
              onClick={() => onSetLightStyle('twinkle')}
              disabled={!hasSelection}
            >
              Twinkle
            </button>
            <button type="button" className={solid} onClick={onDelete} disabled={!hasSelection}>
              Delete Strand
            </button>
          </>
        ) : (
          <>
            <button type="button" className={soft} onClick={() => onScale(0.08)} disabled={!hasSelection}>
              Bigger
            </button>
            <button type="button" className={soft} onClick={() => onScale(-0.08)} disabled={!hasSelection}>
              Smaller
            </button>
            <button type="button" className={soft} onClick={() => onRotate(-15)} disabled={!hasSelection}>
              Rotate Left
            </button>
            <button type="button" className={soft} onClick={() => onRotate(15)} disabled={!hasSelection}>
              Rotate Right
            </button>
            <button type="button" className={soft} onClick={onFlip} disabled={!hasSelection}>
              Flip
            </button>
            <button type="button" className={solid} onClick={onDelete} disabled={!hasSelection}>
              Delete
            </button>
          </>
        )}
      </div>
    </div>
  )
}

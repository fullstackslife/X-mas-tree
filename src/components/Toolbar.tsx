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
  hasSelection,
  onScale,
  onRotate,
  onFlip,
  onDelete,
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
  hasSelection: boolean
  onScale: (delta: number) => void
  onRotate: (delta: number) => void
  onFlip: () => void
  onDelete: () => void
}) {
  const btn =
    'rounded-full px-3 py-2 text-sm font-semibold shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed'
  const solid = `${btn} bg-[#8b1e1e] text-[#fff7e8] hover:bg-[#a32828]`
  const soft = `${btn} bg-[#fff7e8] text-[#3d1f14] hover:bg-white`
  const elf = `${btn} bg-emerald-700 text-[#fff7e8] hover:bg-emerald-600`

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
        className={`grid min-h-[3.5rem] grid-cols-3 gap-2 rounded-2xl p-2 backdrop-blur-sm sm:grid-cols-6 ${
          hasSelection ? 'bg-black/25 opacity-100' : 'pointer-events-none bg-transparent opacity-0'
        }`}
        aria-hidden={!hasSelection}
      >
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
      </div>
    </div>
  )
}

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

      {hasSelection && (
        <div className="flex flex-wrap gap-2 rounded-2xl bg-black/25 p-2 backdrop-blur-sm">
          <button type="button" className={soft} onClick={() => onScale(0.08)}>
            Bigger
          </button>
          <button type="button" className={soft} onClick={() => onScale(-0.08)}>
            Smaller
          </button>
          <button type="button" className={soft} onClick={() => onRotate(-15)}>
            Rotate Left
          </button>
          <button type="button" className={soft} onClick={() => onRotate(15)}>
            Rotate Right
          </button>
          <button type="button" className={soft} onClick={onFlip}>
            Flip
          </button>
          <button type="button" className={solid} onClick={onDelete}>
            Delete
          </button>
        </div>
      )}
    </div>
  )
}

import cozy from '../assets/backgrounds/cozy-room.png'
import snowy from '../assets/backgrounds/snowy-window.png'
import type { BackgroundId } from '../types'

const OPTIONS: { id: BackgroundId; name: string; src: string }[] = [
  { id: 'cozy-room', name: 'Cozy Room', src: cozy },
  { id: 'snowy-window', name: 'Snowy Window', src: snowy },
]

export function BackgroundPicker({
  value,
  snowOn,
  onChange,
  onToggleSnow,
}: {
  value: BackgroundId
  snowOn: boolean
  onChange: (id: BackgroundId) => void
  onToggleSnow: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`overflow-hidden rounded-xl border-2 transition ${
            value === opt.id
              ? 'border-amber-400 shadow-md shadow-amber-900/20'
              : 'border-white/30 hover:border-amber-200/70'
          }`}
          title={opt.name}
        >
          <img src={opt.src} alt={opt.name} className="h-12 w-20 object-cover" />
        </button>
      ))}
      <button
        type="button"
        onClick={onToggleSnow}
        className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
          snowOn
            ? 'bg-sky-100 text-sky-900'
            : 'bg-white/20 text-cream hover:bg-white/30'
        }`}
      >
        {snowOn ? 'Snow On' : 'Snow Off'}
      </button>
    </div>
  )
}

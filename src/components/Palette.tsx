import { useRef } from 'react'
import { DECORATIONS } from '../data/decorations'
import { TREES } from '../data/trees'
import type { DecorationKind, TreeId } from '../types'

const CATEGORIES: { id: DecorationKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ornament', label: 'Ornaments' },
  { id: 'lights', label: 'Lights' },
  { id: 'garland', label: 'Garland' },
  { id: 'topper', label: 'Toppers' },
  { id: 'present', label: 'Presents' },
  { id: 'elf', label: 'Elf' },
]

export function Palette({
  treeId,
  category,
  shakeId,
  onCategory,
  onPickTree,
  onDragStart,
  onTapPlace,
}: {
  treeId: TreeId
  category: DecorationKind | 'all'
  shakeId: string | null
  onCategory: (c: DecorationKind | 'all') => void
  onPickTree: (id: TreeId) => void
  onDragStart: (decorationId: string, e: React.PointerEvent) => void
  onTapPlace: (decorationId: string) => void
}) {
  const items =
    category === 'all' ? DECORATIONS : DECORATIONS.filter((d) => d.kind === category)
  const dragMovedRef = useRef(false)

  return (
    <aside className="flex h-full flex-col gap-3 overflow-hidden rounded-3xl bg-[#3d1f14]/85 p-3 text-[#fff7e8] shadow-xl backdrop-blur-md lg:w-80">
      <div>
        <h2 className="font-display text-xl tracking-wide">Pick a Tree</h2>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {TREES.map((tree) => (
            <button
              key={tree.id}
              type="button"
              onClick={() => onPickTree(tree.id)}
              className={`min-w-[4.5rem] shrink-0 rounded-2xl border-2 bg-[#2a140d]/70 p-1 transition ${
                treeId === tree.id ? 'border-amber-300' : 'border-transparent hover:border-amber-200/40'
              }`}
            >
              <img src={tree.src} alt={tree.name} className="mx-auto h-16 w-auto object-contain" />
              <span className="mt-1 block text-[10px] leading-tight">{tree.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-display text-xl tracking-wide">Decorations</h2>
        <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onCategory(c.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                category === c.id ? 'bg-amber-300 text-[#3d1f14]' : 'bg-white/10 hover:bg-white/20'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid flex-1 grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-5 lg:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`touch-none rounded-2xl bg-[#fff7e8]/10 p-2 transition hover:bg-[#fff7e8]/20 ${
              shakeId === item.id ? 'shake' : ''
            }`}
            title={item.name}
            onPointerDown={(e) => {
              dragMovedRef.current = false
              const startX = e.clientX
              const startY = e.clientY
              const onMove = (ev: PointerEvent) => {
                if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
                  dragMovedRef.current = true
                }
              }
              const onUp = () => {
                window.removeEventListener('pointermove', onMove)
                window.removeEventListener('pointerup', onUp)
              }
              window.addEventListener('pointermove', onMove)
              window.addEventListener('pointerup', onUp)
              onDragStart(item.id, e)
            }}
            onClick={() => {
              // Drag-from-palette already placed on pointerup — don't also enter click-to-place.
              if (dragMovedRef.current) return
              onTapPlace(item.id)
            }}
          >
            {item.kind === 'lights' ? (
              <div className="flex h-12 items-center justify-center gap-1">
                {(item.lightStyle === 'warm-white'
                  ? ['#ffe7b0', '#ffd27a', '#fff1cc']
                  : ['#ff5a5a', '#5ad1ff', '#7dff8a']
                ).map((c, i) => (
                  <span
                    key={i}
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: c, boxShadow: `0 0 6px ${c}` }}
                  />
                ))}
              </div>
            ) : (
              <img
                src={item.src}
                alt={item.name}
                className="mx-auto h-12 w-12 object-contain drop-shadow"
                draggable={false}
              />
            )}
            <span className="mt-1 block truncate text-[10px] opacity-90">{item.name}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}

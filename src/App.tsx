import { toPng } from 'html-to-image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BackgroundPicker } from './components/BackgroundPicker'
import { Palette } from './components/Palette'
import { Toolbar } from './components/Toolbar'
import { TreeCanvas } from './components/TreeCanvas'
import { getDecoration } from './data/decorations'
import { getTree } from './data/trees'
import { useGameStore } from './hooks/useGameStore'
import { playSfx } from './lib/audio'
import { clampScale } from './lib/placement'
import type { DecorationKind } from './types'

export default function App() {
  const store = useGameStore()
  const canvasRef = useRef<HTMLDivElement>(null)
  const [category, setCategory] = useState<DecorationKind | 'all'>('ornament')
  const [ghost, setGhost] = useState<{ decorationId: string; x: number; y: number } | null>(null)
  const dragRef = useRef<{
    mode: 'palette' | 'move'
    decorationId?: string
    itemId?: string
    pointerId: number
    startX: number
    startY: number
    originX?: number
    originY?: number
    moved: boolean
  } | null>(null)
  const storeRef = useRef(store)

  useEffect(() => {
    storeRef.current = store
  }, [store])

  const tree = getTree(store.snapshot.treeId)

  const clientToNorm = useCallback((clientX: number, clientY: number) => {
    const el =
      document.getElementById('tree-stage') ?? canvasRef.current
    if (!el) return { x: 0.5, y: 0.5 }
    const rect = el.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    }
  }, [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || e.pointerId !== drag.pointerId) return
      const dx = e.clientX - drag.startX
      const dy = e.clientY - drag.startY
      if (Math.hypot(dx, dy) > 6) drag.moved = true
      const { x, y } = clientToNorm(e.clientX, e.clientY)
      if (drag.mode === 'palette' && drag.decorationId) {
        setGhost({ decorationId: drag.decorationId, x, y })
      } else if (drag.mode === 'move' && drag.itemId) {
        storeRef.current.moveItem(drag.itemId, x, y, false)
      }
    }

    const onUp = (e: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || e.pointerId !== drag.pointerId) return
      dragRef.current = null
      setGhost(null)
      const s = storeRef.current
      const { x, y } = clientToNorm(e.clientX, e.clientY)

      if (drag.mode === 'palette' && drag.decorationId) {
        if (!drag.moved) return
        s.placeDecoration(drag.decorationId, x, y)
        return
      }

      if (drag.mode === 'move' && drag.itemId) {
        // A plain click should only select — don't nudge the item.
        if (!drag.moved) return
        const item = s.snapshot.items.find((i) => i.id === drag.itemId)
        if (!item) return
        if (item.kind === 'ornament' || item.kind === 'garland') {
          if (!s.isNearTree(x, y, item.kind)) {
            s.moveItem(drag.itemId, drag.originX ?? 0.5, drag.originY ?? 0.45, true)
            return
          }
        }
        s.moveItem(drag.itemId, x, y, true)
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [clientToNorm])

  const onPaletteDragStart = (decorationId: string, e: React.PointerEvent) => {
    e.preventDefault()
    dragRef.current = {
      mode: 'palette',
      decorationId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    }
    const { x, y } = clientToNorm(e.clientX, e.clientY)
    setGhost({ decorationId, x, y })
  }

  const onItemPointerDown = (id: string, e: React.PointerEvent) => {
    e.preventDefault()
    store.setSelectedId(id)
    const item = store.snapshot.items.find((i) => i.id === id)
    dragRef.current = {
      mode: 'move',
      itemId: id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: item?.x,
      originY: item?.y,
      moved: false,
    }
  }

  const onTapPlace = (decorationId: string) => {
    if (dragRef.current?.moved) return
    const def = getDecoration(decorationId)
    if (!def) return
    if (def.kind === 'topper') store.placeDecoration(decorationId, 0.5, 0.11)
    else if (def.kind === 'lights') store.placeDecoration(decorationId, 0.5, 0.48)
    else if (def.kind === 'present')
      store.placeDecoration(decorationId, 0.45 + Math.random() * 0.1, 0.86)
    else if (def.kind === 'elf')
      store.placeDecoration(decorationId, 0.22 + Math.random() * 0.56, 0.22 + Math.random() * 0.5)
    else
      store.placeDecoration(
        decorationId,
        0.46 + Math.random() * 0.08,
        0.35 + Math.random() * 0.28,
      )
  }

  const exportPng = async () => {
    if (!canvasRef.current) return
    try {
      const dataUrl = await toPng(canvasRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `${store.snapshot.treeId}-tree.png`
      a.click()
      playSfx('export-success')
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="app-shell min-h-dvh text-[#fff7e8]">
      <header className="mx-auto flex max-w-7xl flex-col gap-2 px-4 pb-2 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-display text-3xl text-amber-200 drop-shadow sm:text-4xl">Merry & Bright</p>
          <h1 className="font-display text-4xl leading-none sm:text-5xl">Christmas Tree Studio</h1>
          <p className="mt-1 max-w-xl text-sm text-[#ffe8c8]/90">
            {tree.name}: {tree.description} Drag ornaments onto the tree, then export your masterpiece.
          </p>
        </div>
        <BackgroundPicker
          value={store.snapshot.backgroundId}
          snowOn={store.snapshot.snowOn}
          onChange={store.setBackground}
          onToggleSnow={store.toggleSnow}
        />
      </header>

      <main className="mx-auto grid max-w-7xl gap-3 px-4 pb-4 lg:grid-cols-[1fr_20rem] lg:gap-4">
        <section className="flex min-h-[55dvh] flex-col gap-3">
          <div className="min-h-[50dvh] flex-1">
            <TreeCanvas
              treeId={store.snapshot.treeId}
              backgroundId={store.snapshot.backgroundId}
              snowOn={store.snapshot.snowOn}
              treeLean={store.snapshot.treeLean}
              items={store.snapshot.items}
              selectedId={store.selectedId}
              ghost={ghost}
              canvasRef={canvasRef}
              onSelect={store.setSelectedId}
              onBackgroundClick={() => store.setSelectedId(null)}
              onItemPointerDown={onItemPointerDown}
              onCycleLight={store.cycleLightMode}
            />
          </div>
          <Toolbar
            canUndo={store.canUndo}
            canRedo={store.canRedo}
            soundOn={store.soundOn}
            onUndo={store.undo}
            onRedo={store.redo}
            onClear={store.clearAll}
            onRandom={store.randomDecorate}
            onSurprise={store.surpriseMe}
            onHideElf={store.hideTheElf}
            onExport={exportPng}
            onToggleSound={() => store.setSoundOn(!store.soundOn)}
            hasSelection={!!store.selected}
            onScale={(d) =>
              store.selected &&
              store.updateItem(store.selected.id, {
                scale: clampScale(store.selected.kind, store.selected.scale + d),
              })
            }
            onRotate={(d) =>
              store.selected &&
              store.updateItem(store.selected.id, {
                rotation: store.selected.rotation + d,
              })
            }
            onFlip={() =>
              store.selected &&
              store.updateItem(store.selected.id, { flipX: !store.selected.flipX })
            }
            onDelete={() => store.selected && store.deleteItem(store.selected.id)}
          />
        </section>

        <div className="h-[40dvh] lg:h-auto lg:min-h-[70dvh]">
          <Palette
            treeId={store.snapshot.treeId}
            category={category}
            shakeId={store.shakePaletteId}
            onCategory={setCategory}
            onPickTree={store.setTree}
            onDragStart={onPaletteDragStart}
            onTapPlace={onTapPlace}
          />
        </div>
      </main>
    </div>
  )
}

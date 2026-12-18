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
import type { StrandPoint } from './lib/lightStrand'
import { canPlaceLightPoint, clampScale, nextPresentSlot } from './lib/placement'
import {
  clientToStage,
  grabOffsetFrom,
  positionFromPointer,
} from './lib/pointerMath'
import type { DecorationKind, LightStyle } from './types'

type LightsDraft = {
  decorationId: string
  style: LightStyle
  points: StrandPoint[]
}

type PendingPlace = {
  decorationId: string
}

export default function App() {
  const store = useGameStore()
  const canvasRef = useRef<HTMLDivElement>(null)
  const [category, setCategory] = useState<DecorationKind | 'all'>('ornament')
  const [ghost, setGhost] = useState<{ decorationId: string; x: number; y: number } | null>(null)
  const [lightsDraft, setLightsDraft] = useState<LightsDraft | null>(null)
  const [addingLightPoint, setAddingLightPoint] = useState(false)
  const [pendingPlace, setPendingPlace] = useState<PendingPlace | null>(null)
  const dragRef = useRef<{
    mode: 'palette' | 'move' | 'light-anchor'
    decorationId?: string
    itemId?: string
    anchorIndex?: number
    pointerId: number
    startX: number
    startY: number
    originX?: number
    originY?: number
    grabOffsetX: number
    grabOffsetY: number
    moved: boolean
    dragging: boolean
  } | null>(null)
  const storeRef = useRef(store)
  const lightsDraftRef = useRef(lightsDraft)
  const pendingPlaceRef = useRef(pendingPlace)

  useEffect(() => {
    storeRef.current = store
  }, [store])

  useEffect(() => {
    lightsDraftRef.current = lightsDraft
  }, [lightsDraft])

  useEffect(() => {
    pendingPlaceRef.current = pendingPlace
  }, [pendingPlace])

  const tree = getTree(store.snapshot.treeId)
  const lightsMode = !!lightsDraft

  const stageRect = useCallback(() => {
    const el = document.getElementById('tree-stage') ?? canvasRef.current
    return el?.getBoundingClientRect() ?? null
  }, [])

  const clientToNorm = useCallback(
    (clientX: number, clientY: number) => {
      const rect = stageRect()
      if (!rect) return { x: 0.5, y: 0.5 }
      return clientToStage(clientX, clientY, rect)
    },
    [stageRect],
  )

  const finishLightsDraft = useCallback(() => {
    const draft = lightsDraftRef.current
    if (!draft || draft.points.length < 2) {
      setLightsDraft(null)
      return
    }
    storeRef.current.addLightStrand(draft.decorationId, draft.points, draft.style)
    setLightsDraft(null)
  }, [])

  const cancelLightsDraft = useCallback(() => {
    setLightsDraft(null)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightsDraftRef.current) {
          e.preventDefault()
          cancelLightsDraft()
          return
        }
        if (pendingPlaceRef.current) {
          e.preventDefault()
          setPendingPlace(null)
          setGhost(null)
        }
        return
      }
      const draft = lightsDraftRef.current
      if (!draft) return
      if (e.key === 'Enter') {
        e.preventDefault()
        finishLightsDraft()
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        setLightsDraft((d) =>
          d && d.points.length > 0 ? { ...d, points: d.points.slice(0, -1) } : d,
        )
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cancelLightsDraft, finishLightsDraft])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const pending = pendingPlaceRef.current
      if (pending && !dragRef.current) {
        const { x, y } = clientToNorm(e.clientX, e.clientY)
        setGhost({ decorationId: pending.decorationId, x, y })
      }

      const drag = dragRef.current
      if (!drag || e.pointerId !== drag.pointerId) return
      const dx = e.clientX - drag.startX
      const dy = e.clientY - drag.startY
      if (Math.hypot(dx, dy) > 6) {
        drag.moved = true
        drag.dragging = true
      }
      const pointer = clientToNorm(e.clientX, e.clientY)
      if (drag.mode === 'palette' && drag.decorationId) {
        const pos = positionFromPointer(pointer, {
          x: drag.grabOffsetX,
          y: drag.grabOffsetY,
        })
        setGhost({ decorationId: drag.decorationId, x: pos.x, y: pos.y })
      } else if (drag.mode === 'move' && drag.itemId && drag.dragging) {
        const pos = positionFromPointer(pointer, {
          x: drag.grabOffsetX,
          y: drag.grabOffsetY,
        })
        storeRef.current.moveItem(drag.itemId, pos.x, pos.y, false)
      } else if (
        drag.mode === 'light-anchor' &&
        drag.itemId != null &&
        drag.anchorIndex != null
      ) {
        storeRef.current.moveLightAnchor(drag.itemId, drag.anchorIndex, pointer.x, pointer.y, false)
      }
    }

    const onUp = (e: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || e.pointerId !== drag.pointerId) return
      dragRef.current = null
      const s = storeRef.current
      const pointer = clientToNorm(e.clientX, e.clientY)

      if (drag.mode === 'palette' && drag.decorationId) {
        setGhost(null)
        if (!drag.moved) return
        const def = getDecoration(drag.decorationId)
        if (def?.kind === 'lights') return
        const pos = positionFromPointer(pointer, {
          x: drag.grabOffsetX,
          y: drag.grabOffsetY,
        })
        s.placeDecoration(drag.decorationId, pos.x, pos.y)
        return
      }

      if (drag.mode === 'light-anchor' && drag.itemId != null && drag.anchorIndex != null) {
        s.moveLightAnchor(drag.itemId, drag.anchorIndex, pointer.x, pointer.y, true)
        return
      }

      if (drag.mode === 'move' && drag.itemId) {
        // Plain click: select only — never nudge.
        if (!drag.moved || !drag.dragging) {
          setGhost(null)
          return
        }
        const item = s.snapshot.items.find((i) => i.id === drag.itemId)
        if (!item) return
        const pos = positionFromPointer(pointer, {
          x: drag.grabOffsetX,
          y: drag.grabOffsetY,
        })
        if (
          (item.kind === 'ornament' ||
            item.kind === 'garland' ||
            item.kind === 'present') &&
          !s.isNearTree(pos.x, pos.y, item.kind)
        ) {
          s.moveItem(drag.itemId, drag.originX ?? 0.5, drag.originY ?? 0.45, true)
          setGhost(null)
          return
        }
        s.moveItem(drag.itemId, pos.x, pos.y, true)
      }
      setGhost(null)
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

  const beginLightsMode = (decorationId: string) => {
    const def = getDecoration(decorationId)
    if (!def || def.kind !== 'lights') return
    store.setSelectedId(null)
    setPendingPlace(null)
    setAddingLightPoint(false)
    setLightsDraft({
      decorationId,
      style: def.lightStyle ?? 'warm-white',
      points: [],
    })
  }

  const beginPendingPlace = (decorationId: string) => {
    const def = getDecoration(decorationId)
    if (!def || def.kind === 'lights') return
    setLightsDraft(null)
    setPendingPlace({ decorationId })
    const { x, y } =
      def.kind === 'present'
        ? nextPresentSlot(store.snapshot.items)
        : { x: 0.5, y: 0.45 }
    setGhost({ decorationId, x, y })
  }

  const onPaletteDragStart = (decorationId: string, e: React.PointerEvent) => {
    const def = getDecoration(decorationId)
    if (def?.kind === 'lights') {
      e.preventDefault()
      beginLightsMode(decorationId)
      return
    }
    e.preventDefault()
    setPendingPlace(null)
    // Palette ghost: center follows pointer (zero grab offset).
    dragRef.current = {
      mode: 'palette',
      decorationId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      grabOffsetX: 0,
      grabOffsetY: 0,
      moved: false,
      dragging: false,
    }
    const { x, y } = clientToNorm(e.clientX, e.clientY)
    setGhost({ decorationId, x, y })
  }

  const onItemPointerDown = (id: string, e: React.PointerEvent) => {
    if (lightsMode || pendingPlace) return
    e.preventDefault()
    e.stopPropagation()
    // Select immediately on pointer down (Bug F).
    store.setSelectedId(id)
    setAddingLightPoint(false)
    const item = store.snapshot.items.find((i) => i.id === id)
    if (!item || item.kind === 'lights') return
    const pointer = clientToNorm(e.clientX, e.clientY)
    const grab = grabOffsetFrom(pointer, { x: item.x, y: item.y })
    dragRef.current = {
      mode: 'move',
      itemId: id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: item.x,
      originY: item.y,
      grabOffsetX: grab.x,
      grabOffsetY: grab.y,
      moved: false,
      dragging: false,
    }
  }

  const onLightAnchorPointerDown = (id: string, index: number, e: React.PointerEvent) => {
    if (lightsMode) return
    e.preventDefault()
    store.setSelectedId(id)
    dragRef.current = {
      mode: 'light-anchor',
      itemId: id,
      anchorIndex: index,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      grabOffsetX: 0,
      grabOffsetY: 0,
      moved: false,
      dragging: true,
    }
  }

  const placePendingAt = (x: number, y: number) => {
    const pending = pendingPlaceRef.current
    if (!pending) return false
    const ok = store.placeDecoration(pending.decorationId, x, y)
    setPendingPlace(null)
    setGhost(null)
    return ok
  }

  const onStageClick = (x: number, y: number, e: React.MouseEvent) => {
    if (pendingPlace) {
      placePendingAt(x, y)
      return
    }

    if (addingLightPoint && store.selected?.kind === 'lights') {
      store.insertLightPoint(store.selected.id, { x, y })
      setAddingLightPoint(false)
      return
    }

    if (!lightsDraft) return

    if (!canPlaceLightPoint(x, y, store.snapshot.treeId)) {
      return
    }

    const isDouble = e.detail >= 2
    const draft = lightsDraftRef.current
    if (!draft) return
    const points = [...draft.points, { x, y }]
    const next = { ...draft, points }
    setLightsDraft(next)
    lightsDraftRef.current = next

    if (isDouble && points.length >= 2) {
      storeRef.current.addLightStrand(next.decorationId, next.points, next.style)
      setLightsDraft(null)
      lightsDraftRef.current = null
    }
  }

  const onTapPlace = (decorationId: string) => {
    if (dragRef.current?.moved) return
    const def = getDecoration(decorationId)
    if (!def) return
    if (def.kind === 'lights') {
      beginLightsMode(decorationId)
      return
    }
    // Bug B: palette click enters placement mode and waits for a stage tap.
    beginPendingPlace(decorationId)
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

      {(lightsDraft || pendingPlace) && (
        <div className="mx-auto mb-2 flex max-w-7xl flex-wrap items-center gap-2 px-4">
          <div className="flex flex-1 flex-wrap items-center gap-2 rounded-2xl bg-black/35 px-3 py-2 text-sm backdrop-blur-md">
            {lightsDraft ? (
              <>
                <span className="font-semibold text-amber-200">Lights Placement Mode</span>
                <span className="opacity-90">
                  Tap points on the tree to string your lights. Done to finish, Esc to cancel,
                  Backspace removes the last point.
                </span>
                <span className="text-xs opacity-70">
                  {lightsDraft.points.length} point{lightsDraft.points.length === 1 ? '' : 's'}
                  {lightsDraft.points.length < 2 ? ' (need 2+)' : ''}
                </span>
              </>
            ) : (
              <>
                <span className="font-semibold text-amber-200">Place decoration</span>
                <span className="opacity-90">
                  Click or tap on the tree (or rug for presents) to place. Esc cancels.
                </span>
              </>
            )}
          </div>
          {lightsDraft && (
            <>
              <button
                type="button"
                className="rounded-full bg-amber-300 px-4 py-2 text-sm font-bold text-[#3d1f14] disabled:opacity-40"
                disabled={lightsDraft.points.length < 2}
                onClick={finishLightsDraft}
              >
                Done
              </button>
              <button
                type="button"
                className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25"
                onClick={cancelLightsDraft}
              >
                Cancel
              </button>
            </>
          )}
          {pendingPlace && (
            <button
              type="button"
              className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25"
              onClick={() => {
                setPendingPlace(null)
                setGhost(null)
              }}
            >
              Cancel
            </button>
          )}
        </div>
      )}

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
              draftLights={
                lightsDraft
                  ? { style: lightsDraft.style, points: lightsDraft.points }
                  : null
              }
              lightsMode={lightsMode || addingLightPoint || !!pendingPlace}
              canvasRef={canvasRef}
              onSelect={(id) => {
                if (lightsMode || pendingPlace) return
                store.setSelectedId(id)
                setAddingLightPoint(false)
              }}
              onBackgroundClick={() => {
                if (lightsMode) return
                if (pendingPlace) return
                store.setSelectedId(null)
                setAddingLightPoint(false)
              }}
              onStageClick={onStageClick}
              onItemPointerDown={onItemPointerDown}
              onLightAnchorPointerDown={onLightAnchorPointerDown}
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
            selected={store.selected}
            onScale={(d) =>
              store.selected &&
              store.selected.kind !== 'lights' &&
              store.updateItem(store.selected.id, {
                scale: clampScale(store.selected.kind, store.selected.scale + d),
              })
            }
            onRotate={(d) =>
              store.selected &&
              store.selected.kind !== 'lights' &&
              store.updateItem(store.selected.id, {
                rotation: store.selected.rotation + d,
              })
            }
            onFlip={() =>
              store.selected &&
              store.selected.kind !== 'lights' &&
              store.updateItem(store.selected.id, { flipX: !store.selected.flipX })
            }
            onDelete={() => store.selected && store.deleteItem(store.selected.id)}
            onCycleLightMode={() =>
              store.selected?.kind === 'lights' && store.cycleLightMode(store.selected.id)
            }
            onSetLightStyle={(style) =>
              store.selected?.kind === 'lights' && store.setLightStyle(store.selected.id, style)
            }
            onAddLightPoint={() => setAddingLightPoint((v) => !v)}
            onRemoveLightPoint={() =>
              store.selected?.kind === 'lights' && store.removeLightPoint(store.selected.id)
            }
            addingLightPoint={addingLightPoint}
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

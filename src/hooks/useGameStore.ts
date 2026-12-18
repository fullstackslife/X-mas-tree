import { useCallback, useEffect, useMemo, useState } from 'react'
import { DECORATIONS, getDecoration } from '../data/decorations'
import { getTree } from '../data/trees'
import { playPlacementSound, setSoundOn as setAudioOn } from '../lib/audio'
import { createHistory, pushHistory, redoHistory, undoHistory } from '../lib/history'
import {
  clampPointToStage,
  insertAnchorNear,
  migrateLegacyLightPoints,
  moveAnchor,
  removeAnchor,
  type StrandPoint,
} from '../lib/lightStrand'
import {
  canPlaceAt,
  clampScale,
  clampToStage,
  dragClamp,
  fitItemTransform,
  isNearTree as nearTree,
} from '../lib/placement'
import { buildRandomDecorate, computeCharlieLean } from '../lib/randomDecorate'
import { loadSnapshot, saveSnapshot } from '../lib/storage'
import type {
  BackgroundId,
  GameSnapshot,
  LightMode,
  LightStyle,
  PlacedItem,
  TreeId,
} from '../types'

function uid() {
  return `item-${Math.random().toString(36).slice(2, 10)}`
}

const DEFAULT: GameSnapshot = {
  treeId: 'fraser-fir',
  backgroundId: 'cozy-room',
  snowOn: true,
  items: [],
  treeLean: 0,
}

function withLean(snapshot: GameSnapshot): GameSnapshot {
  const tree = getTree(snapshot.treeId)
  const lean = tree.leanOnPlace ? computeCharlieLean(snapshot.items) : 0
  return { ...snapshot, treeLean: lean }
}

function normalizeItem(item: PlacedItem, _treeId: TreeId): PlacedItem {
  // Loading must not rewrite x/y/scale for placed decorations.
  if (item.kind === 'lights') {
    const points = migrateLegacyLightPoints(item.points)
    const cx = points.reduce((s, p) => s + p.x, 0) / points.length
    const cy = points.reduce((s, p) => s + p.y, 0) / points.length
    return {
      ...item,
      points,
      x: cx,
      y: cy,
      scale: 1,
      lightStyle: item.lightStyle ?? getDecoration(item.decorationId)?.lightStyle ?? 'warm-white',
      lightMode: item.lightMode ?? 'on',
    }
  }
  return item
}

/** One-shot normalize for saved scenes — never run mid-drag. */
function normalizeSnapshot(snapshot: GameSnapshot): GameSnapshot {
  const items = snapshot.items.map((item) => normalizeItem(item, snapshot.treeId))
  return withLean({ ...snapshot, items })
}

function centroid(points: StrandPoint[]) {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length
  return { x: cx, y: cy }
}

export function useGameStore() {
  const [history, setHistory] = useState(() => {
    const loaded = loadSnapshot()
    return createHistory(normalizeSnapshot(loaded ?? DEFAULT))
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [soundOn, setSoundOnState] = useState(false)
  const [shakePaletteId, setShakePaletteId] = useState<string | null>(null)

  const snapshot = history.present

  useEffect(() => {
    saveSnapshot(snapshot)
  }, [snapshot])

  const commit = useCallback((next: GameSnapshot) => {
    setHistory((h) => pushHistory(h, withLean(next)))
  }, [])

  const replaceSilent = useCallback((next: GameSnapshot) => {
    setHistory((h) => ({ ...h, present: withLean(next) }))
  }, [])

  const setTree = useCallback(
    (treeId: TreeId) => {
      const tree = getTree(treeId)
      let items = snapshot.items
      if (tree.maxOrnaments != null) {
        const orns = items.filter((i) => i.kind === 'ornament')
        if (orns.length > tree.maxOrnaments) {
          const keep = new Set(orns.slice(0, tree.maxOrnaments).map((o) => o.id))
          items = items.filter((i) => i.kind !== 'ornament' || keep.has(i.id))
        }
      }
      commit({ ...snapshot, treeId, items })
      setSelectedId(null)
    },
    [commit, snapshot],
  )

  const setBackground = useCallback(
    (backgroundId: BackgroundId) => {
      commit({ ...snapshot, backgroundId })
    },
    [commit, snapshot],
  )

  const toggleSnow = useCallback(() => {
    commit({ ...snapshot, snowOn: !snapshot.snowOn })
  }, [commit, snapshot])

  const setSoundOn = useCallback((on: boolean) => {
    setSoundOnState(on)
    setAudioOn(on)
  }, [])

  const isNearTree = useCallback(
    (x: number, y: number, kind: string) => {
      return nearTree(x, y, kind as PlacedItem['kind'], snapshot.treeId)
    },
    [snapshot.treeId],
  )

  const placeDecoration = useCallback(
    (decorationId: string, x: number, y: number): boolean => {
      const def = getDecoration(decorationId)
      if (!def) return false
      // Lights use dedicated point-to-point placement mode.
      if (def.kind === 'lights') return false

      // Zone check from pointer stage coords only — never from event target / overlaps.
      if (!canPlaceAt(x, y, def.kind, snapshot.treeId)) {
        setShakePaletteId(decorationId)
        window.setTimeout(() => setShakePaletteId(null), 450)
        return false
      }

      const tree = getTree(snapshot.treeId)
      let items = [...snapshot.items]

      if (def.kind === 'ornament' && tree.maxOrnaments != null) {
        const count = items.filter((i) => i.kind === 'ornament').length
        if (count >= tree.maxOrnaments) {
          items = items.filter((i) => i.kind !== 'ornament')
        }
      }

      if (def.kind === 'topper') {
        items = items.filter((i) => i.kind !== 'topper')
      }

      const scale = clampScale(def.kind, def.defaultScale)
      const pos = fitItemTransform(x, y, def.kind, scale, snapshot.treeId)

      const item: PlacedItem = {
        id: uid(),
        decorationId: def.id,
        kind: def.kind,
        x: pos.x,
        y: pos.y,
        scale: pos.scale,
        rotation: 0,
        flipX: false,
        sparkleUntil: Date.now() + 700,
      }

      items.push(item)
      commit({ ...snapshot, items })
      setSelectedId(item.id)
      playPlacementSound(def.kind)
      return true
    },
    [commit, snapshot],
  )

  const addLightStrand = useCallback(
    (decorationId: string, points: StrandPoint[], style: LightStyle) => {
      if (points.length < 2) return null
      const c = centroid(points)
      const item: PlacedItem = {
        id: uid(),
        decorationId,
        kind: 'lights',
        x: c.x,
        y: c.y,
        scale: 1,
        rotation: 0,
        flipX: false,
        points: points.map((p) => ({ ...p })),
        lightStyle: style,
        lightMode: style === 'twinkle' ? 'twinkle' : 'on',
        sparkleUntil: Date.now() + 700,
      }
      commit({ ...snapshot, items: [...snapshot.items, item] })
      setSelectedId(item.id)
      playPlacementSound('lights')
      return item.id
    },
    [commit, snapshot],
  )

  const moveItem = useCallback(
    (id: string, x: number, y: number, record = false) => {
      const items = snapshot.items.map((item) => {
        if (item.id !== id) return item
        if (item.kind === 'lights') return item
        if (!record) {
          // Free drag — pointer only, no silhouette / fit reclamp.
          const live = dragClamp(x, y)
          return { ...item, x: live.x, y: live.y }
        }
        // Drop: one gentle stage-edge clamp (topper/lights special-cased inside).
        const fitted = fitItemTransform(
          x,
          y,
          item.kind,
          item.scale,
          snapshot.treeId,
          item.rotation,
        )
        return { ...item, x: fitted.x, y: fitted.y, scale: fitted.scale }
      })
      if (record) commit({ ...snapshot, items })
      else replaceSilent({ ...snapshot, items })
    },
    [commit, replaceSilent, snapshot],
  )

  const moveLightAnchor = useCallback(
    (id: string, index: number, x: number, y: number, record = false) => {
      const items = snapshot.items.map((item) => {
        if (item.id !== id || item.kind !== 'lights' || !item.points) return item
        // No clamp while dragging; gentle stage clamp only on release.
        const moved = moveAnchor(item.points, index, { x, y }, false)
        const points = record ? moved.map((p) => clampPointToStage(p)) : moved
        const c = centroid(points)
        return { ...item, points, x: c.x, y: c.y }
      })
      if (record) commit({ ...snapshot, items })
      else replaceSilent({ ...snapshot, items })
    },
    [commit, replaceSilent, snapshot],
  )

  const insertLightPoint = useCallback(
    (id: string, near: StrandPoint) => {
      const items = snapshot.items.map((item) => {
        if (item.id !== id || item.kind !== 'lights' || !item.points) return item
        const points = insertAnchorNear(item.points, near)
        const c = centroid(points)
        return { ...item, points, x: c.x, y: c.y }
      })
      commit({ ...snapshot, items })
    },
    [commit, snapshot],
  )

  const removeLightPoint = useCallback(
    (id: string, index?: number) => {
      const items = snapshot.items.map((item) => {
        if (item.id !== id || item.kind !== 'lights' || !item.points) return item
        if (item.points.length <= 2) return item
        const idx = index ?? item.points.length - 1
        const points = removeAnchor(item.points, idx)
        const c = centroid(points)
        return { ...item, points, x: c.x, y: c.y }
      })
      commit({ ...snapshot, items })
    },
    [commit, snapshot],
  )

  const updateItem = useCallback(
    (id: string, patch: Partial<PlacedItem>) => {
      const items = snapshot.items.map((item) => {
        if (item.id !== id) return item
        const merged = { ...item, ...patch }
        if (merged.kind === 'lights') {
          const points = migrateLegacyLightPoints(merged.points)
          const c = centroid(points)
          return { ...merged, points, x: c.x, y: c.y, scale: 1 }
        }
        // Bigger/Smaller keeps the center fixed; only stage-edge clamp if it would clip.
        const nextScale = clampScale(merged.kind, merged.scale)
        const pos = clampToStage(
          merged.x,
          merged.y,
          merged.kind,
          nextScale,
          snapshot.treeId,
          merged.rotation,
        )
        return { ...merged, scale: nextScale, x: pos.x, y: pos.y }
      })
      commit({ ...snapshot, items })
    },
    [commit, snapshot],
  )

  const setLightStyle = useCallback(
    (id: string, lightStyle: LightStyle) => {
      const item = snapshot.items.find((i) => i.id === id)
      const nextMode =
        lightStyle === 'twinkle'
          ? 'twinkle'
          : item?.lightMode === 'off'
            ? 'off'
            : 'on'
      updateItem(id, {
        lightStyle,
        decorationId:
          lightStyle === 'warm-white'
            ? 'lights-warm'
            : lightStyle === 'multicolor'
              ? 'lights-multicolor'
              : 'lights-twinkle',
        lightMode: nextMode,
      })
    },
    [snapshot.items, updateItem],
  )

  const deleteItem = useCallback(
    (id: string) => {
      commit({ ...snapshot, items: snapshot.items.filter((i) => i.id !== id) })
      if (selectedId === id) setSelectedId(null)
    },
    [commit, selectedId, snapshot],
  )

  const clearAll = useCallback(() => {
    commit({ ...snapshot, items: [] })
    setSelectedId(null)
  }, [commit, snapshot])

  const cycleLightMode = useCallback(
    (id: string) => {
      const order: LightMode[] = ['on', 'twinkle', 'off']
      const items = snapshot.items.map((item) => {
        if (item.id !== id || item.kind !== 'lights') return item
        const idx = order.indexOf(item.lightMode ?? 'on')
        return { ...item, lightMode: order[(idx + 1) % order.length] }
      })
      commit({ ...snapshot, items })
      playPlacementSound('lights')
    },
    [commit, snapshot],
  )

  const undo = useCallback(() => {
    setHistory((h) => undoHistory(h))
    setSelectedId(null)
  }, [])

  const redo = useCallback(() => {
    setHistory((h) => redoHistory(h))
    setSelectedId(null)
  }, [])

  const randomDecorate = useCallback(() => {
    const items = buildRandomDecorate(snapshot.treeId, false)
    commit({ ...snapshot, items })
    setSelectedId(null)
    playPlacementSound('ornament')
  }, [commit, snapshot])

  const surpriseMe = useCallback(() => {
    const trees: TreeId[] = [
      'fraser-fir',
      'snowy-flocked',
      'pencil-pine',
      'pink-tinsel',
      'charlie-brown',
    ]
    const backgrounds: BackgroundId[] = ['cozy-room', 'snowy-window']
    const treeId = trees[Math.floor(Math.random() * trees.length)]
    const backgroundId = backgrounds[Math.floor(Math.random() * backgrounds.length)]
    const items = buildRandomDecorate(treeId, true)
    commit({ treeId, backgroundId, snowOn: true, items, treeLean: 0 })
    setSelectedId(null)
    playPlacementSound('ornament')
  }, [commit])

  const hideTheElf = useCallback(() => {
    const elves = DECORATIONS.filter((d) => d.kind === 'elf')
    if (elves.length === 0) return
    const pick = elves[Math.floor(Math.random() * elves.length)]
    const spots = [
      { x: 0.12, y: 0.22 },
      { x: 0.88, y: 0.2 },
      { x: 0.18, y: 0.55 },
      { x: 0.82, y: 0.52 },
      { x: 0.28, y: 0.78 },
      { x: 0.72, y: 0.8 },
      { x: 0.5, y: 0.14 },
      { x: 0.62, y: 0.36 },
    ]
    const spot = spots[Math.floor(Math.random() * spots.length)]
    const items = snapshot.items.filter((i) => i.kind !== 'elf')
    const fitted = fitItemTransform(
      spot.x,
      spot.y,
      'elf',
      pick.defaultScale * (0.9 + Math.random() * 0.2),
      snapshot.treeId,
    )
    const item: PlacedItem = {
      id: uid(),
      decorationId: pick.id,
      kind: 'elf',
      x: fitted.x,
      y: fitted.y,
      scale: fitted.scale,
      rotation: (Math.random() - 0.5) * 16,
      flipX: Math.random() > 0.5,
      sparkleUntil: Date.now() + 900,
    }
    items.push(item)
    commit({ ...snapshot, items })
    setSelectedId(item.id)
    playPlacementSound('elf')
  }, [commit, snapshot])

  const selected = useMemo(
    () => snapshot.items.find((i) => i.id === selectedId) ?? null,
    [selectedId, snapshot.items],
  )

  return {
    snapshot,
    selectedId,
    selected,
    soundOn,
    shakePaletteId,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    setTree,
    setBackground,
    toggleSnow,
    setSoundOn,
    placeDecoration,
    addLightStrand,
    moveItem,
    moveLightAnchor,
    insertLightPoint,
    removeLightPoint,
    updateItem,
    setLightStyle,
    deleteItem,
    clearAll,
    cycleLightMode,
    undo,
    redo,
    randomDecorate,
    surpriseMe,
    hideTheElf,
    setSelectedId,
    isNearTree,
  }
}

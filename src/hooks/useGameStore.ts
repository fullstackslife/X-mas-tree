import { useCallback, useEffect, useMemo, useState } from 'react'
import { DECORATIONS, getDecoration } from '../data/decorations'
import { getTree } from '../data/trees'
import { playPlacementSound, setSoundOn as setAudioOn } from '../lib/audio'
import { createHistory, pushHistory, redoHistory, undoHistory } from '../lib/history'
import { buildRandomDecorate, computeCharlieLean } from '../lib/randomDecorate'
import { loadSnapshot, saveSnapshot } from '../lib/storage'
import type {
  BackgroundId,
  GameSnapshot,
  LightMode,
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

export function useGameStore() {
  const [history, setHistory] = useState(() => {
    const loaded = loadSnapshot()
    return createHistory(withLean(loaded ?? DEFAULT))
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
      // Elves can perch anywhere in the scene (classic shelf mischief).
      if (kind === 'elf') return x >= 0.02 && x <= 0.98 && y >= 0.05 && y <= 0.96
      if (kind === 'present') return y > 0.72 && x > 0.1 && x < 0.9
      const tree = getTree(snapshot.treeId)
      const pad = tree.hitPad ?? 0.12
      const cx = 0.5
      const cy = 0.48
      const dx = (x - cx) / (0.38 + pad)
      const dy = (y - cy) / (0.42 + pad)
      return dx * dx + dy * dy <= 1
    },
    [snapshot.treeId],
  )

  const placeDecoration = useCallback(
    (decorationId: string, x: number, y: number): boolean => {
      const def = getDecoration(decorationId)
      if (!def) return false

      if (!isNearTree(x, y, def.kind)) {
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
        x = 0.5
        y = 0.08
      }

      if (def.kind === 'lights') {
        x = 0.5
        y = 0.48
      }

      if (def.kind === 'present') {
        y = Math.max(0.78, Math.min(0.94, y))
      }

      if (def.kind === 'elf') {
        x = Math.min(0.95, Math.max(0.05, x))
        y = Math.min(0.94, Math.max(0.08, y))
      }

      const item: PlacedItem = {
        id: uid(),
        decorationId: def.id,
        kind: def.kind,
        x,
        y,
        scale: def.defaultScale,
        rotation: 0,
        flipX: false,
        lightMode: def.kind === 'lights' ? (def.lightStyle === 'twinkle' ? 'twinkle' : 'on') : undefined,
        sparkleUntil: Date.now() + 700,
      }

      items.push(item)
      commit({ ...snapshot, items })
      setSelectedId(item.id)
      playPlacementSound(def.kind)
      return true
    },
    [commit, isNearTree, snapshot],
  )

  const moveItem = useCallback(
    (id: string, x: number, y: number, record = false) => {
      const items = snapshot.items.map((item) => {
        if (item.id !== id) return item
        if (item.kind === 'topper') return { ...item, x: 0.5, y: 0.08 }
        if (item.kind === 'present') return { ...item, x, y: Math.max(0.78, Math.min(0.94, y)) }
        if (item.kind === 'lights') return { ...item, x: 0.5, y: 0.48 }
        if (item.kind === 'elf') {
          return {
            ...item,
            x: Math.min(0.95, Math.max(0.05, x)),
            y: Math.min(0.94, Math.max(0.08, y)),
          }
        }
        return { ...item, x, y }
      })
      if (record) commit({ ...snapshot, items })
      else replaceSilent({ ...snapshot, items })
    },
    [commit, replaceSilent, snapshot],
  )

  const updateItem = useCallback(
    (id: string, patch: Partial<PlacedItem>) => {
      const items = snapshot.items.map((item) => (item.id === id ? { ...item, ...patch } : item))
      commit({ ...snapshot, items })
    },
    [commit, snapshot],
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
    // Sneaky perch spots around the scene (branches, floor corners, top edges).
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
    const item: PlacedItem = {
      id: uid(),
      decorationId: pick.id,
      kind: 'elf',
      x: spot.x,
      y: spot.y,
      scale: pick.defaultScale * (0.9 + Math.random() * 0.2),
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
    moveItem,
    updateItem,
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

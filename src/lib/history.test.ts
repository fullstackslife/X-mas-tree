import { describe, expect, it } from 'vitest'
import { createHistory, pushHistory, redoHistory, undoHistory } from './history'

describe('history', () => {
  it('supports undo and redo', () => {
    let h = createHistory(1)
    h = pushHistory(h, 2)
    h = pushHistory(h, 3)
    expect(h.present).toBe(3)
    h = undoHistory(h)
    expect(h.present).toBe(2)
    h = undoHistory(h)
    expect(h.present).toBe(1)
    h = redoHistory(h)
    expect(h.present).toBe(2)
  })
})

import { describe, expect, it } from 'vitest'
import { DECORATIONS, ORNAMENT_COUNT } from './decorations'
import { TREES } from './trees'

describe('game data', () => {
  it('includes five trees including Charlie Brown', () => {
    expect(TREES).toHaveLength(5)
    const charlie = TREES.find((t) => t.id === 'charlie-brown')
    expect(charlie?.maxOrnaments).toBe(1)
    expect(charlie?.leanOnPlace).toBe(true)
  })

  it('has at least 20 ornaments and required decoration kinds', () => {
    expect(ORNAMENT_COUNT).toBeGreaterThanOrEqual(20)
    expect(DECORATIONS.some((d) => d.kind === 'lights')).toBe(true)
    expect(DECORATIONS.some((d) => d.kind === 'garland')).toBe(true)
    expect(DECORATIONS.some((d) => d.kind === 'topper')).toBe(true)
    expect(DECORATIONS.some((d) => d.kind === 'present')).toBe(true)
    expect(DECORATIONS.filter((d) => d.kind === 'elf').length).toBeGreaterThanOrEqual(5)
    expect(DECORATIONS.some((d) => d.id === 'elf-shelf-sitter')).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { buildRandomDecorate, computeCharlieLean } from './randomDecorate'

describe('randomDecorate', () => {
  it('limits Charlie Brown ornaments to one', () => {
    const items = buildRandomDecorate('charlie-brown', true)
    expect(items.filter((i) => i.kind === 'ornament')).toHaveLength(1)
    expect(computeCharlieLean(items)).toBe(12)
  })

  it('adds lights and topper for full trees', () => {
    const items = buildRandomDecorate('fraser-fir', true)
    expect(items.some((i) => i.kind === 'lights')).toBe(true)
    expect(items.some((i) => i.kind === 'topper')).toBe(true)
    expect(items.filter((i) => i.kind === 'ornament').length).toBeGreaterThan(3)
  })

  it('can place an elf during surprise decorate', () => {
    let found = false
    for (let i = 0; i < 12; i++) {
      const items = buildRandomDecorate('fraser-fir', true)
      if (items.some((it) => it.kind === 'elf')) {
        found = true
        break
      }
    }
    expect(found).toBe(true)
  })
})

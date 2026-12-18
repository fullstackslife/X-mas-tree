/**
 * @vitest-environment node
 */
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DECORATIONS } from './decorations'

const INTENTIONAL_RECOLORS: Array<[string, string]> = []

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/decorations')

function hashFile(name: string) {
  return createHash('sha256')
    .update(readFileSync(path.join(dir, name)))
    .digest('hex')
}

describe('decoration assets', () => {
  it('does not share identical image hashes across different decoration kinds', () => {
    const byHash = new Map<string, string[]>()
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.png'))) {
      const hash = hashFile(file)
      const id = file.replace(/\.png$/, '')
      const list = byHash.get(hash) ?? []
      list.push(id)
      byHash.set(hash, list)
    }

    const kindOf = (id: string) => DECORATIONS.find((d) => d.id === id)?.kind

    for (const [, ids] of byHash) {
      if (ids.length < 2) continue
      const allowed = INTENTIONAL_RECOLORS.some(
        ([a, b]) => ids.includes(a) && ids.includes(b),
      )
      if (allowed) continue
      const kinds = new Set(ids.map((id) => kindOf(id)).filter(Boolean))
      expect(
        kinds.size,
        `Identical image used by different kinds: ${ids.join(', ')}`,
      ).toBe(1)
    }
  })

  it('maps present-red to a unique present asset (not a garland file)', () => {
    const red = hashFile('present-red.png')
    const green = hashFile('present-green.png')
    const goldTinsel = hashFile('garland-gold-tinsel.png')
    const redBeads = hashFile('garland-red-beads.png')
    expect(red).not.toBe(goldTinsel)
    expect(red).not.toBe(redBeads)
    expect(green).not.toBe(goldTinsel)
    expect(red).not.toBe(green)
  })
})

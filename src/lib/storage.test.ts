import { describe, expect, it } from 'vitest'
import { DEFAULT_LEGACY_LIGHT_POINTS } from './lightStrand'
import { migrateSnapshot } from './storage'
import type { GameSnapshot } from '../types'

describe('storage migration', () => {
  it('migrates a saved light item without points to the preset strand', () => {
    const snapshot: GameSnapshot = {
      treeId: 'fraser-fir',
      backgroundId: 'cozy-room',
      snowOn: true,
      treeLean: 0,
      items: [
        {
          id: 'old-lights',
          decorationId: 'lights-warm',
          kind: 'lights',
          x: 0.5,
          y: 0.48,
          scale: 1,
          rotation: 0,
          flipX: false,
        },
      ],
    }

    const migrated = migrateSnapshot(snapshot)
    expect(migrated.items[0].points).toEqual(DEFAULT_LEGACY_LIGHT_POINTS)
    expect(migrated.items[0].points).toHaveLength(7)
    expect(migrated.items[0].lightMode).toBe('on')
  })
})

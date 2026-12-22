import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TreeCanvas } from './TreeCanvas'
import type { PlacedItem } from '../types'

function renderWithItem(item: PlacedItem) {
  return render(
    <TreeCanvas
      treeId="fraser-fir"
      backgroundId="cozy-room"
      snowOn={false}
      treeLean={0}
      items={[item]}
      selectedId={null}
      ghost={null}
      draftLights={null}
      lightsMode={false}
      canvasRef={{ current: null }}
      onSelect={() => {}}
      onBackgroundClick={() => {}}
      onStageClick={() => {}}
      onItemPointerDown={() => {}}
      onLightAnchorPointerDown={() => {}}
    />,
  )
}

describe('TreeCanvas item alignment', () => {
  it('puts an item center at the known stage coordinate within 4px at 800px and 400px widths', () => {
    const target = { x: 0.35, y: 0.42 }
    const item: PlacedItem = {
      id: 'p1',
      decorationId: 'present-red',
      kind: 'present',
      x: target.x,
      y: target.y,
      scale: 1,
      rotation: 0,
      flipX: false,
    }

    for (const width of [800, 400]) {
      const { container, unmount } = renderWithItem(item)
      const el = container.querySelector('[data-kind="present"]') as HTMLElement | null
      expect(el).not.toBeNull()
      const left = parseFloat(el!.style.left) / 100
      const top = parseFloat(el!.style.top) / 100
      const height = width / 0.72
      expect(Math.abs(left * width - target.x * width)).toBeLessThanOrEqual(4)
      expect(Math.abs(top * height - target.y * height)).toBeLessThanOrEqual(4)
      expect(el!.style.transform).toContain('translate(-50%, -50%)')
      expect(el!.className).not.toContain('-translate-')
      unmount()
    }
  })
})

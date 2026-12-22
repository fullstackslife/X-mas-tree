import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./lib/audio', () => ({
  playPlacementSound: vi.fn(),
  playSfx: vi.fn(),
  setSoundOn: vi.fn(),
  isSoundOn: vi.fn(() => false),
}))

const STAGE_RECT = {
  left: 100,
  top: 50,
  width: 800,
  height: 800 / 0.72,
  right: 900,
  bottom: 50 + 800 / 0.72,
  x: 100,
  y: 50,
  toJSON: () => ({}),
}

function stagePoint(x: number, y: number) {
  return {
    clientX: STAGE_RECT.left + x * STAGE_RECT.width,
    clientY: STAGE_RECT.top + y * STAGE_RECT.height,
  }
}

function stageEl(container: HTMLElement) {
  const el = container.querySelector('#tree-stage') as HTMLElement | null
  expect(el).not.toBeNull()
  return el!
}

describe('palette placement flow', () => {
  beforeEach(() => {
    localStorage.clear()
    const zero = {
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      right: 0,
      bottom: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.id === 'tree-stage' ? (STAGE_RECT as DOMRect) : zero
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('enters placement mode on a palette click and waits for a stage tap', () => {
    const { container } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Presents' }))
    fireEvent.click(screen.getByTitle('Red Present'))

    expect(screen.getByText('Place decoration')).toBeTruthy()
    expect(container.querySelectorAll('[data-kind="present"]')).toHaveLength(0)

    fireEvent.click(stageEl(container), stagePoint(0.5, 0.86))

    const presents = container.querySelectorAll('[data-kind="present"]')
    expect(presents).toHaveLength(1)
    expect(screen.queryByText('Place decoration')).toBeNull()
    expect((presents[0] as HTMLElement).style.left).toBe('50%')
  })

  it('places a garland at capped scale and keeps it draggable after placement', () => {
    const { container } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Garland' }))
    fireEvent.click(screen.getByTitle('Gold Tinsel'))
    fireEvent.click(stageEl(container), stagePoint(0.5, 0.45))

    const garland = container.querySelector('[data-kind="garland"]') as HTMLElement | null
    expect(garland).not.toBeNull()
    expect(garland!.style.left).toBe('50%')
    expect(garland!.style.transform).toContain('scale(0.55)')

    const img = garland!.querySelector('img') as HTMLImageElement
    fireEvent.pointerDown(img, { pointerId: 1, ...stagePoint(0.5, 0.45) })
    fireEvent.pointerMove(window, { pointerId: 1, ...stagePoint(0.3, 0.4) })
    fireEvent.pointerUp(window, { pointerId: 1, ...stagePoint(0.3, 0.4) })

    expect(garland!.style.left).toBe('30%')
    expect(garland!.style.top).toBe('40%')
  })
})

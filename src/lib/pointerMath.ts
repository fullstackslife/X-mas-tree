/** Convert a client pointer into stage-normalized coords (0–1). */
export function clientToStage(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 }
  return {
    x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
    y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
  }
}

/**
 * Item center from pointer, accounting for where the user grabbed relative
 * to the item center. Prevents the classic up-left jump when translate(-50%,-50%)
 * is applied for centering.
 */
export function positionFromPointer(
  pointer: { x: number; y: number },
  grabOffset: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: pointer.x - grabOffset.x,
    y: pointer.y - grabOffset.y,
  }
}

/** Grab offset = pointer − item center (both stage-normalized). */
export function grabOffsetFrom(
  pointer: { x: number; y: number },
  itemCenter: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: pointer.x - itemCenter.x,
    y: pointer.y - itemCenter.y,
  }
}

/** Pixel distance between a stage point and another, given stage size. */
export function stageDeltaPx(
  a: { x: number; y: number },
  b: { x: number; y: number },
  stageWidthPx: number,
  stageHeightPx: number,
): number {
  const dx = (a.x - b.x) * stageWidthPx
  const dy = (a.y - b.y) * stageHeightPx
  return Math.hypot(dx, dy)
}

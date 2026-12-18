export type DragOffset = { x: number; y: number };

export const DRAG_LIMITS = { maxX: 180, maxY: 96 } as const;

export function clampDragOffset(
  offset: DragOffset,
  limits: { maxX: number; maxY: number } = DRAG_LIMITS,
): DragOffset {
  const finite = (value: number) => (Number.isFinite(value) ? value : 0);
  return {
    x: Math.min(limits.maxX, Math.max(-limits.maxX, finite(offset.x))),
    y: Math.min(limits.maxY, Math.max(-limits.maxY, finite(offset.y))),
  };
}

export function moveDragOffset(
  offset: DragOffset,
  deltaX: number,
  deltaY: number,
): DragOffset {
  return clampDragOffset({ x: offset.x + deltaX, y: offset.y + deltaY });
}

export function resetDragOffset(): DragOffset {
  return { x: 0, y: 0 };
}

export function isResetOffset(offset: DragOffset): boolean {
  return offset.x === 0 && offset.y === 0;
}

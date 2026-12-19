import assert from "node:assert/strict";
import { test } from "bun:test";
import {
  clampDragOffset,
  isResetOffset,
  moveDragOffset,
  resetDragOffset,
} from "../components/tui/drag-offset.ts";

test("FR-08 drag offset is clamped so a panel cannot be dragged away", () => {
  assert.deepEqual(clampDragOffset({ x: 9999, y: -9999 }), { x: 180, y: -96 });
  assert.deepEqual(clampDragOffset({ x: -9999, y: 9999 }), { x: -180, y: 96 });
  assert.deepEqual(clampDragOffset({ x: 40, y: 20 }), { x: 40, y: 20 });
});

test("FR-08 drag offset tolerates non-finite values", () => {
  assert.deepEqual(clampDragOffset({ x: NaN, y: Infinity }), { x: 0, y: 0 });
});

test("FR-08 keyboard step moves then clamps at the limit", () => {
  let offset = resetDragOffset();
  offset = moveDragOffset(offset, 8, 0);
  assert.deepEqual(offset, { x: 8, y: 0 });
  offset = moveDragOffset(offset, 24, -24);
  assert.deepEqual(offset, { x: 32, y: -24 });
  offset = moveDragOffset(offset, 10000, 0);
  assert.deepEqual(offset, { x: 180, y: -24 });
  assert.equal(isResetOffset(offset), false);
  assert.equal(isResetOffset(resetDragOffset()), true);
});

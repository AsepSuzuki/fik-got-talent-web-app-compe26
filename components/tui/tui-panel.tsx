"use client";

import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cx } from "@/lib/cx";
import {
  clampDragOffset,
  isResetOffset,
  moveDragOffset,
  resetDragOffset,
  type DragOffset,
} from "./drag-offset";

type TuiPanelProps = {
  title: string;
  /** Accent border: the primary panel on a screen. */
  active?: boolean;
  /** Right-hand meta in the title bar. Defaults to the ASCII corner `─┐`. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** FR-08: allow moving this panel by dragging its title bar. */
  draggable?: boolean;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  origin: DragOffset;
};

export function TuiPanel({
  title,
  active = false,
  aside,
  children,
  className,
  bodyClassName,
  draggable = false,
}: TuiPanelProps) {
  const [offset, setOffset] = useState<DragOffset>({ x: 0, y: 0 });
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const offsetRef = useRef<DragOffset>(offset);

  const applyOffset = useCallback((next: DragOffset) => {
    offsetRef.current = next;
    setOffset(next);
  }, []);

  const reset = useCallback(() => {
    applyOffset(resetDragOffset());
  }, [applyOffset]);

  function onHeaderPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!draggable) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-no-drag]")) return;
    const button = target.closest("button");
    if (button && !button.hasAttribute("data-drag-handle")) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: offsetRef.current,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic or already-released pointers cannot be captured; the
      // header still receives move/up events while the pointer is over it.
    }
    setDraggingId(event.pointerId);
  }

  function onHeaderPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!draggable || !drag || drag.pointerId !== event.pointerId) return;
    applyOffset(
      clampDragOffset({
        x: drag.origin.x + (event.clientX - drag.startX),
        y: drag.origin.y + (event.clientY - drag.startY),
      }),
    );
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDraggingId(null);
  }

  function onGripKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!draggable) return;
    const step = event.shiftKey ? 24 : 8;
    const current = offsetRef.current;
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        applyOffset(moveDragOffset(current, -step, 0));
        break;
      case "ArrowRight":
        event.preventDefault();
        applyOffset(moveDragOffset(current, step, 0));
        break;
      case "ArrowUp":
        event.preventDefault();
        applyOffset(moveDragOffset(current, 0, -step));
        break;
      case "ArrowDown":
        event.preventDefault();
        applyOffset(moveDragOffset(current, 0, step));
        break;
      case "Home":
        event.preventDefault();
        reset();
        break;
    }
  }

  const moved = !isResetOffset(offset);

  return (
    <section
      data-draggable-panel={draggable || undefined}
      data-panel-title={title}
      style={{
        ...(draggable && moved
          ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }
          : {}),
        ...(draggable && draggingId !== null ? { zIndex: 20 } : {}),
      }}
      className={cx(
        "flex min-h-0 flex-col overflow-hidden rounded-tui border bg-panel",
        active ? "border-accent" : "border-line",
        draggable && "relative",
        className,
      )}
    >
      <div
        data-drag-handle-area={draggable || undefined}
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cx(
          "flex h-[34px] shrink-0 items-center justify-between gap-4 border-b border-line bg-surface pl-[13px] pr-[13px]",
          draggable &&
            (draggingId !== null
              ? "cursor-grabbing touch-none select-none"
              : "cursor-grab touch-none"),
        )}
      >
        <h2 className="flex min-w-0 items-center gap-2 font-mono text-[13px] font-bold">
          {draggable && (
            <button
              type="button"
              data-drag-handle=""
              aria-label={`Seret atau gunakan tombol panah untuk memindahkan panel ${title}. Home mengembalikan posisi.`}
              title="Geser panel"
              onKeyDown={onGripKeyDown}
              className="shrink-0 cursor-grab text-dim active:cursor-grabbing"
            >
              <span aria-hidden="true">⠿</span>
            </button>
          )}
          <span aria-hidden="true" className="shrink-0 text-dim">
            ┌─
          </span>
          <span
            className={cx(
              "truncate tracking-[0.02em]",
              active ? "text-accent" : "text-muted",
            )}
          >
            {title}
          </span>
        </h2>
        <span className="flex shrink-0 items-center gap-2 font-mono text-[13px] text-muted">
          {draggable && moved && (
            <button
              type="button"
              data-no-drag=""
              onPointerDown={(event) => event.stopPropagation()}
              onClick={reset}
              className="cursor-pointer text-accent hover:underline"
            >
              [reset]
            </button>
          )}
          {aside ?? (
            <span aria-hidden="true" className="text-dim">
              ─┐
            </span>
          )}
        </span>
      </div>
      <div className={cx("min-h-0 flex-1 px-[23px] py-[21px]", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

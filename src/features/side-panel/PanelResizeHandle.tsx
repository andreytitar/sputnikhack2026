import { useCallback, useRef } from 'react';
import { clampLeftPanelWidth } from '../../layout/sidePanelWidths';
import { useAppStore } from '../../store/useAppStore';

function ResizeGripIcon() {
  return (
    <svg
      className="panel-resize-handle__icon"
      width={10}
      height={22}
      viewBox="0 0 10 22"
      aria-hidden
      focusable="false"
    >
      <rect x={1} y={3} width={2} height={16} rx={0.8} fill="currentColor" />
      <rect x={4} y={3} width={2} height={16} rx={0.8} fill="currentColor" />
      <rect x={7} y={3} width={2} height={16} rx={0.8} fill="currentColor" />
    </svg>
  );
}

type PanelResizeHandleProps = {
  className?: string;
};

export function PanelResizeHandle({ className }: PanelResizeHandleProps) {
  const dragRef = useRef<{ startX: number; startW: number } | null>(null);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startW: useAppStore.getState().leftPanelWidthPx,
    };
  }, []);

  const endDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const vw = window.innerWidth;
    const { setLeftPanelWidthPx } = useAppStore.getState();
    const dw = e.clientX - dragRef.current.startX;
    setLeftPanelWidthPx(clampLeftPanelWidth(dragRef.current.startW + dw, vw));
  }, []);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Изменить ширину боковой панели"
      title="Потяните влево или вправо — изменить ширину панели"
      tabIndex={0}
      className={`panel-resize-handle${className ? ` ${className}` : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <ResizeGripIcon />
    </div>
  );
}

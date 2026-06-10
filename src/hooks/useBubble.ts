import { useState, useCallback, useRef, useEffect } from 'react';
import { startDragging, snapToEdge, getScreenWorkArea, setWindowMode } from '../bridge';
import type { SnapEdge } from '../types/index';

const DRAG_THRESHOLD = 4;

interface BubblePosition {
  x: number;
  y: number;
}

export function useBubble() {
  const [snappedEdge, setSnappedEdge] = useState<SnapEdge>('None');
  const mouseDownPos = useRef<BubblePosition | null>(null);
  const hasDragged = useRef(false);

  useEffect(() => {
    getScreenWorkArea().catch(() => {});
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    mouseDownPos.current = { x: e.clientX, y: e.clientY };
    hasDragged.current = false;
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!mouseDownPos.current || hasDragged.current) return;
    const dx = e.clientX - mouseDownPos.current.x;
    const dy = e.clientY - mouseDownPos.current.y;
    if (Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      hasDragged.current = true;
      startDragging().catch(() => {});
    }
  }, []);

  const handleMouseUp = useCallback(async (e: React.MouseEvent, onClick: () => void) => {
    if (e.button !== 0) return;
    const wasDragging = hasDragged.current;
    mouseDownPos.current = null;
    hasDragged.current = false;
    if (wasDragging) {
      try {
        const result = await snapToEdge();
        setSnappedEdge(result.edge);
      } catch {}
    } else {
      onClick();
    }
  }, []);

  const switchToPanel = useCallback(async () => {
    try { await setWindowMode('panel'); } catch {}
  }, []);

  const switchToBall = useCallback(async () => {
    try { await setWindowMode('ball'); } catch {}
  }, []);

  return {
    snappedEdge,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    switchToPanel,
    switchToBall,
    setSnappedEdge
  };
}

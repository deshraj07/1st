import { useEffect, useRef, useState } from 'react';

const GIFT_POS_STORAGE_KEY = 'petal-pearl-gift-pos';
const EDGE_PADDING = 10;
const DRAG_THRESHOLD_PX = 12;

function clampPosition(x, y, width, height) {
  const maxX = Math.max(EDGE_PADDING, window.innerWidth - width - EDGE_PADDING);
  const maxY = Math.max(EDGE_PADDING, window.innerHeight - height - EDGE_PADDING);
  return {
    x: Math.max(EDGE_PADDING, Math.min(maxX, x)),
    y: Math.max(EDGE_PADDING, Math.min(maxY, y)),
  };
}

export default function MovableRedGift({ onOpen }) {
  const [pos, setPos] = useState(() => {
    try {
      const saved = localStorage.getItem(GIFT_POS_STORAGE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
        return clampPosition(parsed.x, parsed.y, 76, 86);
      }
      return null;
    } catch {
      return null;
    }
  });
  const [isDragging, setIsDragging] = useState(false);

  const btnRef = useRef(null);
  const lastDragTimeRef = useRef(0);
  const dragRef = useRef({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startLeft: 0,
    startTop: 0,
    width: 76,
    height: 86,
  });

  useEffect(() => {
    const handleResize = () => {
      const el = btnRef.current;
      const w = el?.offsetWidth || 76;
      const h = el?.offsetHeight || 86;
      setPos((prev) => (prev ? clampPosition(prev.x, prev.y, w, h) : null));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e) => {
      const state = dragRef.current;
      if (!state.active) return;

      const dx = e.clientX - state.startClientX;
      const dy = e.clientY - state.startClientY;

      if (!state.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        state.moved = true;
        setIsDragging(true);
      }

      if (state.moved) {
        const clamped = clampPosition(
          state.startLeft + dx,
          state.startTop + dy,
          state.width,
          state.height
        );
        setPos(clamped);
      }
    };

    const finishDrag = () => {
      const state = dragRef.current;
      if (!state.active) return;
      state.active = false;
      setIsDragging(false);

      if (state.moved) {
        lastDragTimeRef.current = Date.now();
        setPos((latest) => {
          if (latest) {
            try {
              localStorage.setItem(GIFT_POS_STORAGE_KEY, JSON.stringify(latest));
            } catch {
              // Ignore storage errors
            }
          }
          return latest;
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const el = btnRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    dragRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      width: rect.width,
      height: rect.height,
    };
  };

  const handleClick = () => {
    // Ignore only the click immediately trailing a real drag gesture
    if (Date.now() - lastDragTimeRef.current < 260) {
      return;
    }
    onOpen();
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={`red-gift-fab ${isDragging ? 'is-dragging' : ''}`}
      style={
        pos
          ? {
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              right: 'auto',
              bottom: 'auto',
            }
          : undefined
      }
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      aria-label="Open or drag secret red gift box"
      title="Tap to open or drag anywhere on screen"
    >
      <span className="gift-fab-pulse" aria-hidden="true" />
      <span className="gift-box-art" aria-hidden="true">
        <span className="gift-bow">
          <i />
          <i />
        </span>
        <span className="gift-lid">
          <span className="gift-ribbon-h" />
        </span>
        <span className="gift-base">
          <span className="gift-ribbon-v" />
        </span>
      </span>
      <span className="gift-fab-label">Gift</span>
    </button>
  );
}

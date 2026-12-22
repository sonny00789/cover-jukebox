import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface AnchoredCoachBubbleProps {
  targetSelector: string;
  tag: string;
  message: string;
  gotItLabel: string;
  preferredPlacement?: 'top' | 'bottom' | 'left' | 'right';
  onDismiss: () => void;
}

interface AnchorBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

type ResolvedPlacement = 'top' | 'bottom' | 'left' | 'right' | 'float';

/**
 * Non-blocking Just-In-Time Contextual Coachmark Bubble anchored directly to a live DOM element.
 * Combines NN/g Spatial Anchoring (exact element rim highlight + directional arrow) with SDT Autonomy
 * (zero modal backdrop; 100% of the jukebox controls remain freely clickable).
 */
export const AnchoredCoachBubble: React.FC<AnchoredCoachBubbleProps> = ({
  targetSelector,
  tag,
  message,
  gotItLabel,
  preferredPlacement = 'top',
  onDismiss,
}) => {
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [anchor, setAnchor] = useState<AnchorBox | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [bubbleSize, setBubbleSize] = useState({ w: 292, h: 92 });

  const measure = useCallback(() => {
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector(targetSelector) as HTMLElement | null;
    if (!el) {
      setAnchor(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      setAnchor(null);
      return;
    }
    setAnchor({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [targetSelector]);

  useEffect(() => {
    measure();
    const t1 = window.setTimeout(measure, 120);
    const t2 = window.setTimeout(measure, 360);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('scroll', measure, { passive: true, capture: true });
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, { capture: true });
    };
  }, [measure]);

  useLayoutEffect(() => {
    const el = bubbleRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setBubbleSize({ w: r.width, h: r.height });
    }
  }, [message, viewport.w]);

  if (typeof document === 'undefined' || !message) return null;

  const margin = 10;
  const gap = 12;
  const bw = Math.min(308, viewport.w - margin * 2);
  const bh = bubbleSize.h || 90;

  let placement: ResolvedPlacement = 'float';
  let left = Math.round((viewport.w - bw) / 2);
  let top = Math.max(margin, viewport.h - bh - 16);

  if (anchor) {
    const spaceTop = anchor.top - margin;
    const spaceBottom = viewport.h - (anchor.top + anchor.height) - margin;
    const spaceRight = viewport.w - (anchor.left + anchor.width) - margin;
    const spaceLeft = anchor.left - margin;

    const order: ('top' | 'bottom' | 'right' | 'left')[] =
      viewport.w < 768
        ? preferredPlacement === 'bottom'
          ? ['bottom', 'top']
          : ['top', 'bottom']
        : preferredPlacement === 'right'
          ? ['right', 'top', 'bottom', 'left']
          : preferredPlacement === 'left'
            ? ['left', 'top', 'bottom', 'right']
            : preferredPlacement === 'bottom'
              ? ['bottom', 'top', 'right', 'left']
              : ['top', 'bottom', 'right', 'left'];

    for (const candidate of order) {
      if (candidate === 'top' && spaceTop >= bh + gap) {
        placement = 'top';
        left = anchor.left + anchor.width / 2 - bw / 2;
        top = anchor.top - bh - gap;
        break;
      }
      if (candidate === 'bottom' && spaceBottom >= bh + gap) {
        placement = 'bottom';
        left = anchor.left + anchor.width / 2 - bw / 2;
        top = anchor.top + anchor.height + gap;
        break;
      }
      if (candidate === 'right' && spaceRight >= bw + gap) {
        placement = 'right';
        left = anchor.left + anchor.width + gap;
        top = anchor.top + anchor.height / 2 - bh / 2;
        break;
      }
      if (candidate === 'left' && spaceLeft >= bw + gap) {
        placement = 'left';
        left = anchor.left - bw - gap;
        top = anchor.top + anchor.height / 2 - bh / 2;
        break;
      }
    }

    if (placement === 'float') {
      placement = spaceTop >= spaceBottom ? 'top' : 'bottom';
      left = anchor.left + anchor.width / 2 - bw / 2;
      top = placement === 'top' ? Math.max(margin, anchor.top - bh - gap) : Math.min(viewport.h - bh - margin, anchor.top + anchor.height + gap);
    }

    left = Math.max(margin, Math.min(viewport.w - bw - margin, Math.round(left)));
    top = Math.max(margin, Math.min(viewport.h - bh - margin, Math.round(top)));
  }

  const anchorCx = anchor ? anchor.left + anchor.width / 2 : viewport.w / 2;
  const anchorCy = anchor ? anchor.top + anchor.height / 2 : viewport.h / 2;
  const arrowX = Math.max(20, Math.min(bw - 20, Math.round(anchorCx - left)));
  const arrowY = Math.max(20, Math.min(bh - 20, Math.round(anchorCy - top)));

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-40" data-coach-portal="1">
      {/* Subtle non-blocking highlight ring around the exact target element */}
      {anchor && (
        <div
          aria-hidden="true"
          style={{
            top: `${Math.max(2, anchor.top - 3)}px`,
            left: `${Math.max(2, anchor.left - 3)}px`,
            width: `${anchor.width + 6}px`,
            height: `${anchor.height + 6}px`,
          }}
          className="pointer-events-none fixed rounded-[10px] border-2 border-[#5ce6ff]/90 ftue-pulse-ring transition-[top,left,width,height] duration-200"
        />
      )}

      {/* Element-Anchored Coach Bubble */}
      <div
        ref={bubbleRef}
        role="status"
        aria-live="polite"
        data-coach-bubble="1"
        style={{
          top: `${top}px`,
          left: `${left}px`,
          width: `${bw}px`,
        }}
        className="pointer-events-auto fixed ftue-hint-enter"
      >
        {anchor && placement === 'top' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowX - 6}px` }}
            className="absolute -bottom-[6px] w-3 h-3 rotate-45 bg-[#09182d] border-r border-b border-[#5ce6ff]/80 z-10"
          />
        )}
        {anchor && placement === 'bottom' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowX - 6}px` }}
            className="absolute -top-[6px] w-3 h-3 rotate-45 bg-[#0e223d] border-l border-t border-[#5ce6ff]/80 z-10"
          />
        )}
        {anchor && placement === 'right' && (
          <span
            aria-hidden="true"
            style={{ top: `${arrowY - 6}px` }}
            className="absolute -left-[6px] w-3 h-3 rotate-45 bg-[#0b1c33] border-l border-b border-[#5ce6ff]/80 z-10"
          />
        )}
        {anchor && placement === 'left' && (
          <span
            aria-hidden="true"
            style={{ top: `${arrowY - 6}px` }}
            className="absolute -right-[6px] w-3 h-3 rotate-45 bg-[#0b1c33] border-r border-t border-[#5ce6ff]/80 z-10"
          />
        )}

        <div className="relative rounded-[10px] bg-gradient-to-b from-[#0e223d]/97 to-[#081528]/98 border border-[#5ce6ff]/80 shadow-[0_14px_34px_rgba(0,0,0,0.85),0_0_22px_rgba(56,226,255,0.28)] px-3 py-2.5">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-start gap-1.5 min-w-0 text-[10px] font-black tracking-wider uppercase leading-tight text-[#7eeeff]">
              <span className="w-[6px] h-[6px] mt-[3px] rounded-full bg-[#38e2ff] shadow-[0_0_6px_#38e2ff] animate-pulse shrink-0" />
              <span className="break-words">{tag}</span>
            </span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label={gotItLabel}
              data-coach-dismiss="1"
              className="p-0.5 rounded-[4px] text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[12px] font-bold text-[#eef7ff] leading-snug mt-1">{message}</p>
        </div>
      </div>
    </div>,
    document.body
  );
};

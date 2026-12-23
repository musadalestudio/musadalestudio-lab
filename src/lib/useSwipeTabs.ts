import { useRef, type TouchEvent } from 'react';

/**
 * Swipe left or right on a tab's content to move to the next or previous tab.
 * Swipes that start in a text box, a dropdown or anything that scrolls
 * sideways are left alone, so typing and scrolling still work.
 */
export function useSwipeTabs<T extends string>(tabs: T[], value: T, onChange: (next: T) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  function onTouchStart(e: TouchEvent) {
    const el = e.target as HTMLElement;
    if (e.touches.length !== 1 || el.closest('input, textarea, select, [contenteditable="true"], .no-swipe')) {
      start.current = null;
      return;
    }
    start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  function onTouchEnd(e: TouchEvent) {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    // A clear sideways swipe: long enough, and mostly sideways.
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = tabs.indexOf(value);
    const next = tabs[i + (dx < 0 ? 1 : -1)];
    if (next) onChange(next);
  }

  return { onTouchStart, onTouchEnd };
}

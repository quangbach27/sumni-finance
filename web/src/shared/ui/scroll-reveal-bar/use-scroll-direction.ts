import { useEffect, useState } from 'react';

/** Smallest scroll movement (px) that changes visibility, to avoid flicker. */
const THRESHOLD = 8;

const getScrollTop = (target: EventTarget | null) => {
  if (target instanceof Element) return target.scrollTop;
  return window.scrollY;
};

/**
 * Returns `true` while the user is scrolling down and `false` once they scroll up
 * (or reach the top). Listens in the capture phase so scrolls in any container,
 * including nested scrollers, are seen.
 */
export function useHideOnScroll(enabled: boolean): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const lastTops = new WeakMap<EventTarget, number>();

    const onScroll = (event: Event) => {
      const target = event.target ?? document;
      const top = getScrollTop(event.target);

      if (top <= 0) {
        lastTops.set(target, 0);
        setHidden(false);
        return;
      }

      const last = lastTops.get(target);
      if (last === undefined) {
        lastTops.set(target, top);
        return;
      }

      const delta = top - last;
      if (Math.abs(delta) < THRESHOLD) return;

      lastTops.set(target, top);
      setHidden(delta > 0);
    };

    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      setHidden(false);
    };
  }, [enabled]);

  return enabled && hidden;
}

import { useEffect, useRef, useState } from 'react';

/** Tracks an element's height in px; attach the returned ref to it. */
export function useElementHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Fires once on observe, so the first measurement needs no extra read.
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, height] as const;
}

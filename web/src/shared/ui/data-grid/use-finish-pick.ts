import { useEffect, useRef } from 'react';

import type { CellProps } from 'react-datasheet-grid';

/** For popover cells: ends editing after a pick and moves to the next cell. */
export function useFinishPick(
  focus: boolean,
  stopEditing: CellProps<unknown, unknown>['stopEditing'],
) {
  // The grid has no API to move the active cell and ignores Tab while a `disableKeys`
  // cell is being edited, so after a pick we press Tab once editing has really ended.
  const advanceRef = useRef(false);
  useEffect(() => {
    if (focus || !advanceRef.current) return;
    advanceRef.current = false;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Child effects run before the grid's own, so its key listener still sees the old
    // `editing` state here; wait a frame for it to be refreshed.
    const frame = requestAnimationFrame(() =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })),
    );
    return () => cancelAnimationFrame(frame);
  }, [focus]);

  return () => {
    advanceRef.current = true;
    stopEditing({ nextRow: false });
  };
}

/**
 * `memo` comparator for grid cells: shallow equal, except `stopEditing` is ignored on
 * inactive cells. The grid recreates `stopEditing` whenever the active row changes, which
 * would re-render every cell; only the active cell (the one being edited) ever calls it,
 * and a cell re-renders anyway when it becomes active, picking up the current callback.
 */
export function areCellPropsEqual<P extends { active: boolean; stopEditing: unknown }>(
  prev: Readonly<P>,
  next: Readonly<P>,
) {
  const keys = Object.keys(next) as (keyof P)[];
  if (keys.length !== Object.keys(prev).length) return false;

  return keys.every(
    (key) =>
      (key === 'stopEditing' && !prev.active && !next.active) || Object.is(prev[key], next[key]),
  );
}

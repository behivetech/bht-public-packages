/**
 * The order the items of a list take once one item's box has changed, as
 * indexes into the old order. The other items are first put in a stable
 * partition (unticked in their order, then ticked in theirs), so a list that
 * is not split yet (Enter after the last ticked item adds an unticked item
 * below the ticked ones) is repaired rather than trusted. The changed item
 * then sinks to the very end when it is now ticked, or returns to the end of
 * the unticked items, just above the ticked ones, when it was cleared.
 *
 * Kept as a pure function over the checked flags so the rule is testable
 * without an editor.
 *
 * @param checked - The checked flags of the list, in order, after the change.
 * @param changed - The index of the item whose box just changed.
 * @returns The old indexes in their new order.
 */
export const getChecklistOrder = (
  checked: boolean[],
  changed: number,
): number[] => {
  const rest = checked.map((_, index) => index).filter((i) => i !== changed);
  const unchecked = rest.filter((index) => !checked[index]);
  const done = rest.filter((index) => checked[index]);

  return checked[changed]
    ? [...unchecked, ...done, changed]
    : [...unchecked, changed, ...done];
};

/**
 * The index the changed item belongs at once the list is ordered by
 * `getChecklistOrder`.
 *
 * @param checked - The checked flags of the list, in order, after the change.
 * @param changed - The index of the item whose box just changed.
 * @returns The index the changed item belongs at (equal to `changed` when it stays).
 */
export const getChecklistTarget = (
  checked: boolean[],
  changed: number,
): number => getChecklistOrder(checked, changed).indexOf(changed);

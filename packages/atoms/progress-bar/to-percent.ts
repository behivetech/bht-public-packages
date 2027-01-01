/** Keeps a progress value between 0 and 100 and whole, rounded down so that 100 shows only at 100; anything that is not a number is 0. */
export const toPercent = (value: number) =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, Math.floor(value))) : 0;

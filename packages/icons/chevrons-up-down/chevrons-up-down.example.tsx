import { ChevronsUpDownIcon } from "./chevrons-up-down.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const ChevronsUpDownIconSizes = () => (
  <>
    <ChevronsUpDownIcon size="sm" />
    <ChevronsUpDownIcon />
    <ChevronsUpDownIcon size="lg" />
    <ChevronsUpDownIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedChevronsUpDownIcon = () => (
  <ChevronsUpDownIcon titleAccess="Chevrons Up Down" />
);

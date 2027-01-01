import { CalendarIcon } from "./calendar.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const CalendarIconSizes = () => (
  <>
    <CalendarIcon size="sm" />
    <CalendarIcon />
    <CalendarIcon size="lg" />
    <CalendarIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedCalendarIcon = () => <CalendarIcon titleAccess="Calendar" />;

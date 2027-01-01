import { PrinterIcon } from "./printer.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const PrinterIconSizes = () => (
  <>
    <PrinterIcon size="sm" />
    <PrinterIcon />
    <PrinterIcon size="lg" />
    <PrinterIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedPrinterIcon = () => <PrinterIcon titleAccess="Printer" />;

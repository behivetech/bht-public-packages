import { useEffect, useRef, useState } from "react";
import { useReturnFocus } from "./use-return-focus.js";

/** A panel the page mounts itself. Radix would call the handler as the dialog unmounts; the panel does it here. */
const Panel = ({ onClose }: { onClose: () => void }) => {
  const returnFocus = useReturnFocus();
  const latest = useRef(returnFocus);
  useEffect(() => {
    latest.current = returnFocus;
  });
  useEffect(
    () => () => {
      window.setTimeout(
        () => latest.current(new Event("focus", { cancelable: true })),
        0,
      );
    },
    [],
  );
  return (
    <div role="dialog" aria-label="Panel">
      <button type="button" onClick={onClose}>
        Close panel
      </button>
    </div>
  );
};

/** Focus returns to "Open panel" when the panel closes. */
export const BasicUseReturnFocus = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open panel
      </button>
      {open && <Panel onClose={() => setOpen(false)} />}
    </>
  );
};

import { Button } from "@behivetech/atoms.button";
import { Tooltip } from "./tooltip.js";

export const BasicTooltip = () => (
  <Tooltip label="Rectangle">
    <Button variant="secondary">Rect</Button>
  </Tooltip>
);

export const TooltipSides = () => (
  <div style={{ display: "flex", gap: "1.5rem", padding: "3rem" }}>
    <Tooltip label="Above" side="top">
      <Button variant="secondary">Top</Button>
    </Tooltip>
    <Tooltip label="To the right" side="right">
      <Button variant="secondary">Right</Button>
    </Tooltip>
    <Tooltip label="Below" side="bottom">
      <Button variant="secondary">Bottom</Button>
    </Tooltip>
    <Tooltip label="To the left" side="left">
      <Button variant="secondary">Left</Button>
    </Tooltip>
  </div>
);

/** The case a bare Radix tooltip cannot do — and the reason this is an atom. */
export const DisabledTrigger = () => (
  <Tooltip label="You do not have permission to edit roads" side="right">
    <Button variant="secondary" disabled>
      Road
    </Button>
  </Tooltip>
);

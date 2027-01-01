import { type HTMLAttributes, type ReactNode } from "react";

import "./empty-state.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { emptyState } from "./empty-state.block.web";

export interface EmptyStateProps extends HTMLAttributes<HTMLDivElement> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Icon or illustration shown above the description */
  icon?: ReactNode;
  /** Message explaining the empty state */
  description: ReactNode;
  /** Action content rendered below the description (typically a Button) */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof emptyState>;
}

/**
 * Generic centered placeholder for empty lists/grids/results: icon, a
 * description, and an optional action. Modeled on AntD's `Empty` — reusable
 * anywhere something has nothing to show yet, not tied to any one feature.
 */
export const EmptyState = ({
  className,
  icon,
  description,
  children,
  styles,
  ...rest
}: EmptyStateProps) => {
  const [rootProps, childProps] = useBlock(
    emptyState,
    {},
    { className, styles },
  );

  return (
    <div {...rest} {...rootProps}>
      {icon !== undefined && <div {...childProps("icon")}>{icon}</div>}
      <p {...childProps("description")}>{description}</p>
      {children !== undefined && (
        <div {...childProps("action")}>{children}</div>
      )}
    </div>
  );
};

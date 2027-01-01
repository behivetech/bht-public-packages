import { type HTMLAttributes } from "react";

import "./page.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { page } from "./page.block.web";

export interface PageProps extends HTMLAttributes<HTMLDivElement> {
  /** Document title rendered into a `<title>` tag */
  title?: string;
  /** Meta description rendered into a `<meta name="description">` tag */
  description?: string;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Page content */
  children?: React.ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof page>;
}

export const Page = ({
  title,
  description,
  className,
  children,
  styles,
  ...rest
}: PageProps) => {
  const [rootProps] = useBlock(page, {}, { className, styles });

  return (
    <>
      {title && <title>{title}</title>}
      {description && <meta name="description" content={description} />}
      <div {...rest} {...rootProps}>
        {children}
      </div>
    </>
  );
};

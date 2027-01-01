import type { ReactNode } from "react";

export type FixtureCardPadding = "none" | "sm" | "md" | "lg";

/** The props both forms of the fixture take, so the two can be rendered with the same input. */
export interface FixtureCardProps {
  padding?: FixtureCardPadding;
  icon?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  interactive?: boolean;
  scrollableBody?: boolean;
  className?: string;
  children?: ReactNode;
}

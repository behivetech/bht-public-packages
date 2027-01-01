import type { ReactNode } from "react";
import type { BlockSchemeProps } from "./native-types.js";

/**
 * The web `BlockSchemeProvider`: it renders its children and nothing else, so the same tree works on both
 * platforms. A web block follows the page's color scheme through the token sheet, so there is nothing to
 * force. It calls no React hook and imports nothing from React at run time, so it needs no `"use client"`.
 *
 * @param props `children` to render; `scheme` and `brand` are used on native only.
 */
export const BlockSchemeProvider = ({
  children,
}: BlockSchemeProps): ReactNode => children;

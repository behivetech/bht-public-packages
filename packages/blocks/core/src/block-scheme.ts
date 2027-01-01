import { createContext, createElement, useContext } from "react";
import { useColorScheme } from "react-native";
import type { BlockSchemeProps, NativeBrand, Scheme } from "./native-types.js";

/** The scheme an app forces for every block below it; `undefined` follows the device. */
export const BlockSchemeContext = createContext<Scheme | undefined>(undefined);

/** The brand an app gives every block below it; `undefined` is the registry's own colors. */
export const BlockBrandContext = createContext<NativeBrand | undefined>(
  undefined,
);

/**
 * Forces one color scheme for every block below it, for an app that has only one (a dark-only app) or one
 * that switches it itself (the app holds the choice and passes it as `scheme`), and gives them a brand's
 * colors (`brand`, the table the tokens generator writes with `BRAND_NATIVE_OUT`) in place of the registry's.
 * Without it a native block follows the device's scheme through `useColorScheme()` and uses the registry's colors.
 * A prop left out is the one of the provider above this one; `brand={null}` takes the brand off.
 *
 * @param props `scheme` to force, `brand` to color with, and the tree they apply to.
 */
export const BlockSchemeProvider = ({
  scheme,
  brand,
  children,
}: BlockSchemeProps) => {
  const outerScheme = useContext(BlockSchemeContext);
  const outerBrand = useContext(BlockBrandContext);
  const given = brand === undefined ? outerBrand : (brand ?? undefined);

  return createElement(
    BlockSchemeContext.Provider,
    { value: scheme ?? outerScheme },
    createElement(BlockBrandContext.Provider, { value: given }, children),
  );
};

/**
 * The color scheme the blocks at this point of the tree are drawn in: the one the nearest
 * `BlockSchemeProvider` forces, else the device's. For code that resolves a block itself (`resolveBlock`)
 * or draws something in the same scheme as the blocks around it.
 *
 * @returns `"dark"` or `"light"`.
 */
export const useBlockScheme = (): Scheme => {
  const forced = useContext(BlockSchemeContext);
  const device = useColorScheme();

  return forced ?? (device === "dark" ? "dark" : "light");
};

/**
 * The brand the blocks at this point of the tree are drawn in: the one the nearest `BlockSchemeProvider` gives.
 * For code that resolves a block itself (`resolveBlock`, which takes it as `brand`).
 *
 * @returns The brand table, or `undefined` when the blocks use the registry's own colors.
 */
export const useBlockBrand = (): NativeBrand | undefined =>
  useContext(BlockBrandContext);
